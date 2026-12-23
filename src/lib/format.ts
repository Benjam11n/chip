import type { TableConfig } from "~/engine/types.ts";

const whole = new Intl.NumberFormat("en-US");
const list = new Intl.ListFormat("en-US");

export const formatChips = (n: number) => whole.format(n);
export const formatList = (items: string[]) => list.format(items);
export const formatBlinds = ({
  smallBlind,
  bigBlind,
}: Pick<TableConfig, "smallBlind" | "bigBlind">) =>
  `${formatChips(smallBlind)}/${formatChips(bigBlind)}`;
