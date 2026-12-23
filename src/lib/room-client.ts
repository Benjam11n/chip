import { apply } from "~/engine/apply.ts";
import { RuleError } from "~/engine/rules.ts";
import type { Command, Table } from "~/engine/types.ts";
import type { ClientMessage, ServerMessage, Snapshot } from "~/shared/protocol.ts";

import { deviceToken, randomId } from "./device.ts";

export type RoomState = Snapshot & {
  /** Your player id, null when watching, undefined until the server has said. */
  you: string | null | undefined;
  connected: boolean;
  gone: boolean;
};

/** How long a live server may take to answer before the connection counts as dead. */
const REPLY_TIMEOUT_MS = 4000;
const HEARTBEAT_MS = 30_000;

type Pending = { id: string; command: Command };

/**
 * Live connection to one table. Your own moves show immediately by running the
 * same engine here, then the server's answer replaces the guess.
 */
export class RoomClient {
  #socket: WebSocket | undefined;
  #retry: ReturnType<typeof setTimeout> | undefined;
  #replyTimer: ReturnType<typeof setTimeout> | undefined;
  #attempts = 0;
  #stopped = true;
  #server: Table;
  #pending: Pending[] = [];
  #state: RoomState;
  #listeners = new Set<() => void>();
  #code: string;
  #onError: (message: string) => void = () => {};

  constructor(code: string, initial: Snapshot) {
    this.#code = code;
    this.#server = initial.table;
    this.#state = { ...initial, you: undefined, connected: false, gone: false };
  }

  getState = () => this.#state;

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  onError(handler: (message: string) => void) {
    this.#onError = handler;
  }

  start() {
    this.#stopped = false;
    this.#connect();
    const heartbeat = setInterval(this.#wake, HEARTBEAT_MS);
    document.addEventListener("visibilitychange", this.#wake);
    window.addEventListener("online", this.#wake);
    return () => {
      this.#stopped = true;
      clearTimeout(this.#retry);
      clearTimeout(this.#replyTimer);
      clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", this.#wake);
      window.removeEventListener("online", this.#wake);
      this.#socket?.close();
      this.#socket = undefined;
    };
  }

  send = (command: Command) => {
    const id = randomId();
    if (!this.#transmit({ type: "command", id, command })) return;
    this.#pending.push({ id, command });
    this.#update({});
  };

  sit = (name: string) => this.#transmit({ type: "sit", id: randomId(), name });
  seatGuest = (name: string) => this.#transmit({ type: "seatGuest", id: randomId(), name });
  undo = () => this.#transmit({ type: "undo", id: randomId() });
  takeBack = () => this.#transmit({ type: "takeBack", id: randomId() });

  #transmit(message: ClientMessage) {
    if (this.#socket?.readyState !== WebSocket.OPEN) {
      this.#onError("You’re offline. Reconnecting…");
      this.#wake();
      return false;
    }
    this.#socket.send(JSON.stringify(message));
    this.#expectReply(this.#socket);
    return true;
  }

  #connect() {
    clearTimeout(this.#retry);
    const socket = new WebSocket(`${location.origin.replace(/^http/, "ws")}/ws/${this.#code}`);
    this.#socket = socket;
    socket.addEventListener("open", () => {
      socket.send(JSON.stringify({ type: "hello", token: deviceToken() } satisfies ClientMessage));
      this.#expectReply(socket);
    });
    socket.addEventListener("message", ({ data }) => {
      if (socket !== this.#socket) return;
      clearTimeout(this.#replyTimer);
      if (data !== "pong") this.#receive(JSON.parse(String(data)) as ServerMessage);
    });
    socket.addEventListener("close", () => this.#dropped(socket));
  }

  #dropped(socket: WebSocket) {
    if (this.#stopped || socket !== this.#socket) return;
    this.#socket = undefined;
    // Anything unconfirmed may or may not have landed. The next full state says which.
    this.#pending = [];
    this.#update({ connected: false });
    if (this.#state.gone) return;
    const delay = Math.min(8000, 300 * 2 ** this.#attempts++);
    this.#retry = setTimeout(() => this.#connect(), delay * (0.7 + Math.random() * 0.6));
  }

  /** After sleep or a silent Wi-Fi drop, a dead socket still looks open. Only silence tells. */
  #expectReply(socket: WebSocket) {
    clearTimeout(this.#replyTimer);
    this.#replyTimer = setTimeout(() => {
      socket.close();
      this.#dropped(socket);
    }, REPLY_TIMEOUT_MS);
  }

  #wake = () => {
    if (document.visibilityState !== "visible" || this.#stopped || this.#state.gone) return;
    const socket = this.#socket;
    if (!socket) return this.#connect();
    if (socket.readyState !== WebSocket.OPEN) return;
    socket.send("ping");
    this.#expectReply(socket);
  };

  #receive(message: ServerMessage) {
    if (message.type === "gone") return this.#update({ gone: true });
    if (message.type === "error") {
      this.#pending = this.#pending.filter((p) => p.id !== message.id);
      this.#onError(message.message);
      return this.#update({});
    }
    this.#attempts = 0;
    this.#server = message.table;
    this.#pending = this.#pending.filter((p) => p.id !== message.ack);
    const { you, log, online, lastMoveBy, canTakeBack } = message;
    this.#update({ you, log, online, lastMoveBy, canTakeBack, connected: true });
  }

  #update(patch: Partial<RoomState>) {
    let table = this.#server;
    for (const { command } of this.#pending) {
      try {
        table = apply(table, command).table;
      } catch (error) {
        // Not legal against what we know. The server decides, and explains if it refuses.
        if (!(error instanceof RuleError)) throw error;
      }
    }
    this.#state = { ...this.#state, ...patch, table };
    for (const listener of this.#listeners) listener();
  }
}
