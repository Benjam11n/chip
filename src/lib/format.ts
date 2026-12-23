import type { Street, TableConfig } from "~/engine/types.ts";

const whole = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumSignificantDigits: 3,
});
const list = new Intl.ListFormat("en-US");

export const formatChips = (n: number) => whole.format(n);
/** Short enough to fit on a chip. Exact below 10,000. */
export const formatShort = (n: number) => (n < 10_000 ? whole : compact).format(n);
/** What someone is up or down. */
export const formatNet = (n: number) =>
  n === 0 ? "Even" : `${n > 0 ? "+" : "−"}${whole.format(Math.abs(n))}`;
export const formatList = (items: string[]) => list.format(items);
export const formatBlinds = ({
  smallBlind,
  bigBlind,
}: Pick<TableConfig, "smallBlind" | "bigBlind">) =>
  `${formatChips(smallBlind)}/${formatChips(bigBlind)}`;

export const STREET_LABEL: Record<Street, string> = {
  preflop: "Before the flop",
  flop: "Flop",
  turn: "Turn",
  river: "River",
  showdown: "Showdown",
  done: "",
};
