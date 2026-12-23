import { expect, test } from "vite-plus/test";

import type { LogEvent } from "~/engine/types.ts";
import type { LogEntry } from "~/shared/protocol.ts";

import { groupHistory, readHistory } from "./history.ts";

/** Newest first, the way the server sends it. */
const logOf = (...events: (LogEvent & { actor?: string })[]): LogEntry[] =>
  events.map(({ actor, ...event }, i) => ({ id: i + 1, at: 0, event, by: actor })).toReversed();

const dealt: LogEvent = { kind: "dealt", amount: 1 };
const called: LogEvent = { kind: "called", playerId: "cat", amount: 60 };
const folded: LogEvent = { kind: "folded", playerId: "cat" };

test("a corrected move is one line holding every mistake", () => {
  const lines = readHistory(
    logOf(
      dealt,
      called,
      { kind: "tookBack", playerId: "cat", original: called },
      { kind: "checked", playerId: "ben" },
      folded,
      { kind: "undone", playerId: "ana", original: folded },
      { kind: "raised", playerId: "cat", amount: 120 },
    ),
  );
  expect(lines.map((line) => line.event.kind)).toEqual(["raised", "checked", "dealt"]);
  expect(lines[0]?.mistakes).toEqual([
    { event: called, undoneBy: "cat" },
    { event: folded, undoneBy: "ana" },
  ]);
});

test("undoing a move also removes what the table did because of it", () => {
  const lines = readHistory(
    logOf(
      dealt,
      folded,
      { kind: "returned", playerId: "ben", amount: 5 },
      { kind: "won", playerId: "ben", amount: 10 },
      { kind: "undone", playerId: "ana", original: folded },
    ),
  );
  expect(lines.map((line) => line.event.kind)).toEqual(["folded", "dealt"]);
  expect(lines[0]?.undone?.by).toBe("ana");
});

test("someone else's award stays on its own line", () => {
  const wrong: LogEvent = { kind: "awarded", amount: 20, winners: ["ana"], potIndex: 0 };
  const right: LogEvent = { kind: "awarded", amount: 20, winners: ["ben"], potIndex: 0 };
  const lines = readHistory(
    logOf(
      { ...wrong, actor: "ben" },
      { kind: "won", playerId: "ana", amount: 20 },
      { kind: "undone", playerId: "ana", original: wrong },
      { ...right, actor: "ana" },
      { kind: "won", playerId: "ben", amount: 20 },
    ),
  );
  expect(lines.map((line) => [line.by, line.undone?.by])).toEqual([
    [undefined, undefined],
    ["ana", undefined],
    ["ben", "ana"],
  ]);
});

test("a mistake from an earlier round is never pinned on a later move", () => {
  const lines = readHistory(
    logOf(
      called,
      { kind: "tookBack", playerId: "cat", original: called },
      { kind: "street", street: "turn" },
      { kind: "checked", playerId: "cat" },
    ),
  );
  expect(lines[0]?.mistakes).toEqual([]);
  expect(lines.at(-1)?.undone?.by).toBe("cat");
});

test("an undo whose original has dropped off the log still shows", () => {
  const lines = readHistory(logOf({ kind: "undone", playerId: "ana", original: called }));
  expect(lines.map((line) => line.event.kind)).toEqual(["undone"]);
});

test("each round is titled with its hand, newest first, and an undone deal isn't a round", () => {
  const sections = groupHistory(
    readHistory(
      logOf(
        { kind: "joined", playerId: "cat" },
        dealt,
        called,
        { kind: "street", street: "flop" },
        { kind: "checked", playerId: "cat" },
        { kind: "dealt", amount: 2 },
        { kind: "undone", playerId: "ana", original: { kind: "dealt", amount: 2 } },
      ),
    ),
  );
  expect(sections.map((s) => [s.hand, s.street, s.lines.map((l) => l.event.kind)])).toEqual([
    [1, "flop", ["dealt", "checked"]],
    [1, "preflop", ["called"]],
    [undefined, undefined, ["joined"]],
  ]);
});
