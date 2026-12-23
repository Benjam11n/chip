/** Standard casino colours, largest first. */
export const CHIP_DENOMINATIONS = [
  { value: 25_000, body: "#2f9c95", spot: "#f4efe0", ink: "#fff" },
  { value: 5000, body: "#e8833a", spot: "#3a2413", ink: "#2a1608" },
  { value: 1000, body: "#f0c541", spot: "#3b3212", ink: "#2a2308" },
  { value: 500, body: "#8a5cc2", spot: "#f1e6ff", ink: "#fff" },
  { value: 100, body: "#434a54", spot: "#e9e4d6", ink: "#fff" },
  { value: 25, body: "#3fae6a", spot: "#f0f7e8", ink: "#06240f" },
  { value: 5, body: "#dd4a3a", spot: "#fbeee4", ink: "#fff" },
  { value: 1, body: "#efe9da", spot: "#4a6fa5", ink: "#24303f" },
] as const;

export type Chip = (typeof CHIP_DENOMINATIONS)[number];
export type ChipCount = { chip: Chip; count: number };

/** Fewest chips that make the amount. */
export function toFewestChips(amount: number): ChipCount[] {
  let rest = amount;
  return CHIP_DENOMINATIONS.flatMap((chip) => {
    const count = Math.floor(rest / chip.value);
    rest -= count * chip.value;
    return count > 0 ? [{ chip, count }] : [];
  });
}

/** How someone's stack really looks: the same amount with plenty of small chips. */
export function toPlayableChips(amount: number, smallBlind: number): ChipCount[] {
  const smallest = CHIP_DENOMINATIONS.find((c) => c.value <= smallBlind)?.value ?? 1;
  let rest = amount;
  return CHIP_DENOMINATIONS.flatMap((chip) => {
    // Break one of each chip into the next size down, stopping at the smallest in play.
    const keep = chip.value > smallest ? chip.value : 0;
    const count = Math.max(0, Math.floor((rest - keep) / chip.value));
    rest -= count * chip.value;
    return count > 0 ? [{ chip, count }] : [];
  });
}

/** Up to four chips worth tapping to build a bet, smallest first. */
export function betChips(smallBlind: number, max: number): Chip[] {
  const usable = CHIP_DENOMINATIONS.toReversed().filter((c) => c.value <= Math.max(max, 1));
  const from = usable.findLastIndex((c) => c.value <= smallBlind);
  return usable.slice(Math.max(0, from)).slice(0, 4);
}
