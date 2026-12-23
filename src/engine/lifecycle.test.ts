import { expect, test } from "vite-plus/test";

import { waitingOn } from "./hand.ts";
import { RuleError } from "./rules.ts";
import { seated } from "./table.ts";
import { act, run, tableOf } from "./test-support.ts";
import type { Command, SeatCommand } from "./types.ts";

const deal = { type: "deal" } as const;

test("the eleventh player can fill a vacated seat without erasing the departing stack", () => {
  const full = tableOf(Object.fromEntries(Array.from("abcdefghij", (id) => [id, 100])));
  const join = { type: "seat", playerId: "k", name: "Kay" } as const;
  expect(() => run(full, join)).toThrow(RuleError);
  const updated = run(full, { type: "leave", playerId: "d" }, join, deal);
  expect(seated(updated)).toHaveLength(10);
  expect(updated.players.find((p) => p.id === "d")).toMatchObject({ stack: 100, left: true });
  expect(updated.hand?.order).toEqual(Array.from("bcefghijka"));
});

test("seat moves wrap past departed players and change who posts the blinds", () => {
  const table = run(
    tableOf({ a: 100, b: 100, c: 100, d: 100 }),
    { type: "leave", playerId: "b" },
    { type: "move", playerId: "a", by: 1 },
    { type: "move", playerId: "d", by: 1 },
    deal,
  );
  expect(table.hand).toMatchObject({ button: "d", order: ["a", "c", "d"], bets: { a: 5, c: 10 } });
});

test("a mid-hand return keeps the fold and the original buy-in until the next deal", () => {
  const table = run(
    tableOf({ a: 100, b: 100, c: 100 }),
    deal,
    { type: "leave", playerId: "b" },
    { type: "seat", playerId: "b", name: "Bee" },
  );
  expect(table.players[1]).toMatchObject({ name: "Bee", stack: 95, boughtIn: 100 });
  expect(waitingOn(table)).toEqual(["c", "a"]);
  const next = run(table, act(table, "a", { type: "fold" }), deal);
  expect(next.hand?.button).toBe("b");
  expect(waitingOn(next)).toContain("b");
});

test("a new arrival takes over an abandoned table without inheriting anyone's chips", () => {
  const table = run(
    tableOf({ a: 90, b: 110 }),
    { type: "leave", playerId: "a" },
    { type: "leave", playerId: "b" },
    { type: "seat", playerId: "c", name: "Cy" },
  );
  expect(table.hostId).toBe("c");
  expect(table.players.map((p) => p.stack)).toEqual([90, 110, 1000]);
});

const blocked: (Command | SeatCommand)[] = [
  deal,
  { type: "blinds", smallBlind: 10, bigBlind: 20 },
  { type: "move", playerId: "b", by: -1 },
  { type: "end", value: true },
  { type: "leave", playerId: "b" },
];
for (const command of blocked) {
  test(`an unpaid showdown blocks ${command.type} without changing the pot`, () => {
    const table = run(tableOf({ a: 5, b: 5 }), deal);
    expect(table.hand?.street).toBe("showdown");
    const before = structuredClone(table);
    expect(() => run(table, command)).toThrow(RuleError);
    expect(table).toEqual(before);
  });
}

test("ending freezes deals, new seats and purchases until reopening", () => {
  const ended = run(tableOf({ a: 100, b: 100 }), { type: "end", value: true });
  expect(() => run(ended, deal)).toThrow(RuleError);
  expect(() => run(ended, { type: "seat", playerId: "c", name: "Cat" })).toThrow(RuleError);
  expect(() => run(ended, { type: "buyIn", playerId: "a", amount: 100 })).toThrow(RuleError);
  const reopened = run(ended, { type: "end", value: false }, deal);
  expect(reopened.players.map((p) => p.stack)).toEqual([95, 90]);
});

test("a rebuy at the stack limit counts once and invalid amounts never change either balance", () => {
  const table = run(tableOf({ a: 990, b: 1000 }), {
    type: "buyIn",
    playerId: "a",
    amount: 1e9 - 990,
  });
  for (const amount of [1, 0, -1, 0.5, NaN, Infinity]) {
    expect(() => run(table, { type: "buyIn", playerId: "a", amount })).toThrow(RuleError);
  }
  expect(table.players[0]).toMatchObject({ stack: 1e9, boughtIn: 1e9 });
});

test("multiple live purchases cannot raise the all-in limit and settle once on departure", () => {
  const buy = { type: "buyIn", playerId: "a", amount: 100 } as const;
  const hand = run(tableOf({ a: 100, b: 100 }), deal, buy, buy);
  expect(hand.players[0]).toMatchObject({ stack: 95, pendingChips: 200, boughtIn: 300 });
  expect(() => run(hand, act(hand, "a", { type: "raise", to: 101 }))).toThrow(RuleError);
  const finished = run(hand, { type: "leave", playerId: "a" });
  expect(finished.players.map((p) => p.stack)).toEqual([295, 105]);
  expect(finished.players[0]?.pendingChips).toBeUndefined();
  const returned = run(finished, { type: "seat", playerId: "a", name: "A" }, deal);
  expect(returned.players[0]?.stack).toBe(285);
});

test("buying at showdown leaves all side pots intact until the final award", () => {
  const start = run(tableOf({ a: 100, b: 50, c: 100 }), deal);
  const showdown = run(
    start,
    act(start, "a", { type: "raise", to: 100 }),
    act(start, "b", { type: "call", to: 50 }),
    act(start, "c", { type: "call", to: 100 }),
  );
  const bought = run(showdown, { type: "buyIn", playerId: "b", amount: 1000 });
  expect(bought.hand?.pots).toEqual(showdown.hand?.pots);
  const partial = run(bought, { type: "award", potIndex: 0, winners: ["b"] });
  expect(partial.players[1]).toMatchObject({ stack: 150, pendingChips: 1000 });
  const finished = run(partial, { type: "award", potIndex: 1, winners: ["c"] });
  expect(finished.players.map((p) => p.stack)).toEqual([0, 1150, 100]);
});

test("a player who already folded receives the new chips immediately", () => {
  const start = run(tableOf({ a: 100, b: 100, c: 100 }), deal);
  const table = run(start, act(start, "b", { type: "fold" }), {
    type: "buyIn",
    playerId: "b",
    amount: 100,
  });
  expect(table.players[1]).toMatchObject({ stack: 195, boughtIn: 200 });
  expect(waitingOn(table)).not.toContain("b");
});
