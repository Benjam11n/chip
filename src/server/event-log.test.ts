import { expect, test } from "vite-plus/test";

import type { LogEntry } from "~/shared/protocol.ts";

import { recordEvents } from "./event-log.ts";

test("a batch crossing the 1,000-event limit drops only the oldest events", () => {
  const log: LogEntry[] = [];
  for (let i = 0; i < 999; i++) recordEvents(log, [{ kind: "checked", playerId: "b" }], "b");
  recordEvents(
    log,
    [
      { kind: "folded", playerId: "b" },
      { kind: "returned", playerId: "c", amount: 5 },
      { kind: "won", playerId: "c", amount: 10 },
    ],
    "a",
  );
  expect(log).toHaveLength(1000);
  expect(log.at(-1)?.id).toBe(3);
  expect(log.slice(0, 3).map((e) => [e.id, e.by])).toEqual([
    [1002, undefined],
    [1001, undefined],
    [1000, "a"],
  ]);
});
