import { expect, test } from "vite-plus/test";

import { toPlayableChips } from "./chips.ts";

test("chip piles always add up to the stack", () => {
  for (const smallBlind of [1, 5, 25]) {
    for (let amount = 0; amount < 12000; amount += 7) {
      const total = toPlayableChips(amount, smallBlind).reduce(
        (sum, p) => sum + p.chip.value * p.count,
        0,
      );
      expect(total).toBe(amount);
    }
  }
});
