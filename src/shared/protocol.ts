import { z } from "zod";

import {
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  MAX_TABLE_NAME_LENGTH,
  stakesProblem,
} from "~/engine/table.ts";
import type { Command, LogEvent, Table } from "~/engine/types.ts";

const id = z.string().min(1).max(40);
const chips = z.int().positive().max(1e9);
const token = z.uuid();
/** Loose on purpose: the engine checks names and explains what is wrong with them. */
const name = z.string().max(100);

const action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("fold") }),
  z.object({ type: z.literal("check") }),
  z.object({ type: z.literal("call"), to: chips }),
  z.object({ type: z.literal("raise"), to: chips }),
]);

const street = z.enum(["preflop", "flop", "turn", "river", "showdown", "done"]);

/** Everything a phone may ask for. Taking a seat is separate because the server picks the id. */
const command = z.discriminatedUnion("type", [
  z.object({ type: z.literal("deal") }),
  z.object({ type: z.literal("act"), playerId: id, street, action }),
  z.object({
    type: z.literal("award"),
    potIndex: z.int().min(0).max(20),
    winners: z.array(id).min(1).max(MAX_PLAYERS),
  }),
  z.object({ type: z.literal("buyIn"), playerId: id, amount: chips }),
  z.object({ type: z.literal("sitOut"), playerId: id, value: z.boolean() }),
  z.object({ type: z.literal("leave"), playerId: id }),
  z.object({
    type: z.literal("move"),
    playerId: id,
    by: z.union([z.literal(1), z.literal(-1)]),
  }),
  z.object({ type: z.literal("blinds"), smallBlind: chips, bigBlind: chips }),
  z.object({ type: z.literal("end"), value: z.boolean() }),
]) satisfies z.ZodType<Command>;

export const clientMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("hello"), token }),
  z.object({ type: z.literal("sit"), id, name }),
  z.object({ type: z.literal("seatGuest"), id, name }),
  z.object({ type: z.literal("undo"), id }),
  z.object({ type: z.literal("takeBack"), id }),
  z.object({ type: z.literal("command"), id, command }),
]);

export const newTableSchema = z
  .object({
    token,
    hostName: z.string().trim().min(1).max(MAX_NAME_LENGTH),
    name: z.string().trim().min(1).max(MAX_TABLE_NAME_LENGTH),
    smallBlind: chips,
    bigBlind: chips,
    buyIn: chips,
  })
  .superRefine((table, ctx) => {
    const message = stakesProblem(table);
    if (message) ctx.addIssue({ code: "custom", message });
  });

export type ClientMessage = z.infer<typeof clientMessageSchema>;
export type NewTable = z.infer<typeof newTableSchema>;

export type LogEntry = {
  id: number;
  at: number;
  event: LogEvent;
  by?: string;
};

export type Snapshot = {
  table: Table;
  /** Newest first. */
  log: LogEntry[];
  online: string[];
  /** Who made the latest move the host could undo, if there is one. */
  lastMoveBy: string | null;
  /** Who can take back their own latest move without changing anyone else's. */
  canTakeBack: string[];
};

export type ServerMessage =
  | ({ type: "state"; you: string | null; ack: string | null } & Snapshot)
  | { type: "error"; id: string; message: string }
  | { type: "gone" };
