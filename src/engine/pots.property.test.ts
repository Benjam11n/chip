import { expect, test } from "vite-plus/test";

import { buildPots, splitPot } from "./pots.ts";
import { run, tableOf } from "./test-support.ts";

test("each chip is contested by exactly the live players who covered it", () => {
  const hand = run(tableOf({ a: 100, b: 100, c: 100, d: 100 }), { type: "deal" }).hand;
  if (!hand) throw new Error("Expected a dealt hand");
  const { order } = hand;

  // Exhaust all four stack depths and fold patterns with at least two survivors.
  for (let pattern = 0; pattern < 4 ** order.length; pattern++) {
    const committed: Record<string, number> = Object.fromEntries(
      order.map((id, i) => [id, 1 + (Math.floor(pattern / 4 ** i) % 4)]),
    );
    for (let mask = 0; mask < 2 ** order.length; mask++) {
      const folded = order.filter((_, i) => mask & (1 << i));
      const live = order.filter((id) => !folded.includes(id));
      if (live.length < 2) continue;

      // Count one chip at a time, including dead money above the deepest live stack.
      const expected = new Map<string, number>();
      const deepest = Math.max(...live.map((p) => committed[p] ?? 0));
      for (const amount of Object.values(committed)) {
        for (let chip = 1; chip <= amount; chip++) {
          const eligible = live.filter(
            (player) => (committed[player] ?? 0) >= Math.min(chip, deepest),
          );
          const key = eligible.join("");
          expected.set(key, (expected.get(key) ?? 0) + 1);
        }
      }
      const pots = buildPots({ ...hand, committed, folded });
      expect(pots, JSON.stringify({ committed, folded })).toEqual(
        [...expected].map(([ids, amount]) => ({ amount, eligible: ids.split(""), winners: [] })),
      );
    }
  }
});

test("splitting any remainder follows seat order, even when winners are tapped backwards", () => {
  const order = Array.from("abcdefghij");
  for (let count = 2; count <= order.length; count++) {
    const winners = order.slice(-count);
    for (let remainder = 0; remainder < count; remainder++) {
      const amount = 100 * count + remainder;
      const paid = splitPot({ amount, eligible: order, winners: winners.toReversed() }, order);
      expect(paid).toEqual(
        Object.fromEntries(winners.map((id, i) => [id, i < remainder ? 101 : 100])),
      );
    }
  }
});
