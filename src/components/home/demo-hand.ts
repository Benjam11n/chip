import { apply } from "~/engine/apply.ts";
import { bettingOptions } from "~/engine/hand.ts";
import { createTable } from "~/engine/table.ts";
import type { Action, Command, Table } from "~/engine/types.ts";

type Step = [player: string, move: "fold" | "check" | "call" | number];

const names = ["Maya", "Theo", "Priya", "Sam", "Jules", "Omar"];

function openingTable(): Table {
  let table = createTable({ name: "Demo", smallBlind: 5, bigBlind: 10, buyIn: 1000 }, "Maya");
  for (const name of names) table = apply(table, { type: "seat", playerId: name, name }).table;
  const stacks = [1240, 865, 1530, 410, 1000, 955];
  table.players.forEach((p, i) => {
    p.stack = stacks[i] ?? 1000;
  });
  return table;
}

/** In whatever order people got round to it, the way a home game goes. */
const steps: Step[] = [
  ["Sam", "call"],
  ["Jules", 40],
  ["Omar", "fold"],
  ["Priya", "call"],
  ["Maya", "call"],
  ["Theo", "fold"],
  ["Sam", "call"],
  ["Sam", "check"],
  ["Jules", 125],
  ["Maya", "call"],
  ["Priya", "fold"],
  ["Sam", 370],
  ["Jules", "fold"],
  ["Maya", "call"],
];

function toAction(table: Table, [player, move]: Step): Action {
  if (typeof move === "number") return { type: "raise", to: move };
  if (move === "call") return { type: "call", to: bettingOptions(table, player)?.callTo ?? 0 };
  return { type: move };
}

function playHand(): Table[] {
  const frames = [openingTable()];
  const run = (toCommand: (table: Table) => Command) => {
    const last = frames.at(-1);
    if (last) frames.push(apply(last, toCommand(last)).table);
  };
  run(() => ({ type: "deal" }));
  for (const step of steps) {
    run((table) => ({
      type: "act",
      playerId: step[0],
      street: table.hand?.street ?? "done",
      action: toAction(table, step),
    }));
  }
  run(() => ({ type: "award", potIndex: 0, winners: ["Maya"] }));
  return frames;
}

/** A real hand, played by the real engine, one frame per move. */
export const demoFrames: Table[] = playHand();
