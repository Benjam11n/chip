import { DurableObject } from "cloudflare:workers";

import { apply } from "~/engine/apply.ts";
import { RuleError } from "~/engine/rules.ts";
import { createTable } from "~/engine/table.ts";
import { type Move, takeBack } from "~/engine/take-back.ts";
import type { Command, SeatCommand, Table } from "~/engine/types.ts";
import {
  type ClientMessage,
  clientMessageSchema,
  type LogEntry,
  type NewTable,
  type ServerMessage,
  type Snapshot,
} from "~/shared/protocol.ts";

import { authorize } from "./authorize.ts";
import { recordEvents, undoEvent } from "./history.ts";

const IDLE_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_MOVES = 40;
const MAX_MESSAGE_LENGTH = 4096;

/** Everything kept on disk for one table. */
type SavedRoom = {
  table: Table;
  log: LogEntry[];
  /** Secret device token to player id. Never leaves the server. */
  devices: Record<string, string>;
  /** Recent moves that can still be undone, oldest first. */
  moves: Move[];
};

type Attachment = { token: string };

/** One poker table. Messages are handled one at a time, so moves can't race each other. */
export class TableRoom extends DurableObject<Env> {
  #room: SavedRoom | undefined;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#room = ctx.storage.kv.get<SavedRoom>("room");
    // Answers keep-alives without waking the object from hibernation.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  /** Returns false when the code is already taken. */
  async create({ token, hostName, ...config }: NewTable): Promise<boolean> {
    if (this.#room) return false;
    const hostId = crypto.randomUUID();
    const room: SavedRoom = {
      table: createTable(config, hostId),
      log: [],
      devices: { [token]: hostId },
      moves: [],
    };
    this.#run(room, { type: "seat", playerId: hostId, name: hostName }, hostId);
    this.#room = room;
    await this.#save();
    return true;
  }

  snapshot(): Snapshot | null {
    return this.#room ? this.#snapshot(this.#room) : null;
  }

  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected a WebSocket", { status: 426 });
    }
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    if (!this.#room) {
      this.#send(server, { type: "gone" });
      server.close(4404, "No such table");
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  override async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    if (typeof data !== "string" || data.length > MAX_MESSAGE_LENGTH)
      return ws.close(1009, "Too large");
    let message: ClientMessage;
    try {
      message = clientMessageSchema.parse(JSON.parse(data));
    } catch {
      return ws.close(1008, "Bad message");
    }
    if (!this.#room) return this.#send(ws, { type: "gone" });

    if (message.type === "hello") {
      ws.serializeAttachment({ token: message.token } satisfies Attachment);
      return this.#broadcast();
    }
    try {
      this.#handle(this.#room, ws, message);
    } catch (error) {
      if (!(error instanceof RuleError)) throw error;
      return this.#send(ws, { type: "error", id: message.id, message: error.message });
    }
    await this.#save();
    this.#broadcast({ ws, id: message.id });
  }

  override webSocketClose(ws: WebSocket) {
    this.#broadcast(undefined, ws);
  }

  override async alarm() {
    if (this.ctx.getWebSockets().length > 0) {
      await this.ctx.storage.setAlarm(Date.now() + IDLE_LIFETIME_MS);
      return;
    }
    this.#room = undefined;
    await this.ctx.storage.deleteAll();
  }

  #handle(room: SavedRoom, ws: WebSocket, message: Exclude<ClientMessage, { type: "hello" }>) {
    const token = this.#tokenOf(ws);
    if (!token) throw new RuleError("Reconnect to the table and try again.");

    if (message.type === "sit") {
      const playerId = room.devices[token] ?? crypto.randomUUID();
      this.#run(room, { type: "seat", playerId, name: message.name }, playerId);
      room.devices[token] = playerId;
      return;
    }

    const actor = this.#playerOf(room, token);
    if (!actor) throw new RuleError("Take a seat first.");
    const isHost = room.table.hostId === actor;

    if (message.type === "seatGuest") {
      if (!isHost) throw new RuleError("Only the host can add players.");
      this.#run(room, { type: "seat", playerId: crypto.randomUUID(), name: message.name }, actor);
    } else if (message.type === "undo") {
      if (!isHost) throw new RuleError("Only the host can undo someone else’s move.");
      const last = room.moves.pop();
      if (!last) throw new RuleError("There’s nothing to undo.");
      recordEvents(room.log, [undoEvent("undone", actor, last)]);
      room.table = last.before;
    } else if (message.type === "takeBack") {
      const result = takeBack(room.moves, room.table, actor);
      if (!result)
        throw new RuleError("Others have already answered that. Ask the host to undo it.");
      const removed = room.moves.findLast((move) => move.by === actor);
      if (!removed) throw new RuleError("There’s nothing to undo.");
      recordEvents(room.log, [undoEvent("tookBack", actor, removed)]);
      Object.assign(room, result);
    } else {
      authorize(room.table, actor, message.command);
      this.#run(room, message.command, actor);
    }
  }

  #run(room: SavedRoom, command: Command | SeatCommand, actor: string) {
    const before = room.table;
    const { table, log } = apply(before, command);
    room.table = table;
    recordEvents(room.log, log, actor);

    if (command.type === "deal" || command.type === "act" || command.type === "award") {
      room.moves = [...room.moves, { before, command, by: actor, event: log[0] }].slice(-MAX_MOVES);
    } else if (command.type === "buyIn" && log[0]?.kind === "queued") {
      // A take-back may reverse a bet, never the purchase or its availability.
      room.moves = room.moves.filter(
        (move) =>
          move.before.handCount === table.handCount ||
          (move.command.type === "deal" && move.before.handCount === table.handCount - 1),
      );
      for (const { before: snapshot, command: past } of room.moves) {
        const player = snapshot.players.find((p) => p.id === command.playerId);
        if (!player) continue;
        player.boughtIn += command.amount;
        if (past.type === "deal") player.stack += command.amount;
        else player.pendingChips = (player.pendingChips ?? 0) + command.amount;
      }
    } else if (command.type === "seat" || command.type === "sitOut") {
      // Undoing a bet shouldn't also remove someone who sat down after it.
      room.moves = room.moves.map((move) => ({
        ...move,
        before: apply(move.before, command).table,
      }));
    } else {
      room.moves = [];
    }
  }

  async #save() {
    this.ctx.storage.kv.put("room", this.#room);
    await this.ctx.storage.setAlarm(Date.now() + IDLE_LIFETIME_MS);
  }

  #tokenOf(ws: WebSocket) {
    return (ws.deserializeAttachment() as Attachment | null)?.token ?? null;
  }

  #playerOf(room: SavedRoom, token: string | null) {
    const id = token && room.devices[token];
    return id && room.table.players.some((p) => p.id === id && !p.left) ? id : null;
  }

  #snapshot(room: SavedRoom, closing?: WebSocket): Snapshot {
    const online = this.ctx
      .getWebSockets()
      .filter((ws) => ws !== closing)
      .map((ws) => this.#playerOf(room, this.#tokenOf(ws)))
      .filter((id) => id !== null);
    return {
      table: room.table,
      log: room.log,
      online: [...new Set(online)],
      lastMoveBy: room.moves.at(-1)?.by ?? null,
      canTakeBack: [...new Set(room.moves.map((move) => move.by))].filter((by) =>
        takeBack(room.moves, room.table, by),
      ),
    };
  }

  #broadcast(ack?: { ws: WebSocket; id: string }, closing?: WebSocket) {
    const room = this.#room;
    if (!room) return;
    const snapshot = this.#snapshot(room, closing);
    for (const ws of this.ctx.getWebSockets()) {
      const token = this.#tokenOf(ws);
      if (ws === closing || !token) continue;
      this.#send(ws, {
        type: "state",
        you: this.#playerOf(room, token),
        ack: ack?.ws === ws ? ack.id : null,
        ...snapshot,
      });
    }
  }

  #send(ws: WebSocket, message: ServerMessage) {
    try {
      ws.send(JSON.stringify(message));
    } catch {
      // The socket closed first. It gets the full state when it reconnects.
    }
  }
}
