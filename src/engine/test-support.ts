import { apply } from "./apply.ts";
import { createTable } from "./table.ts";
import type { Action, Command, SeatCommand, Table } from "./types.ts";

const config = { name: "Test", smallBlind: 5, bigBlind: 10, buyIn: 1000 };

export function tableOf(stacks: Record<string, number>): Table {
  let table = createTable(config, Object.keys(stacks)[0] ?? "");
  for (const [id, stack] of Object.entries(stacks)) {
    table = apply(table, { type: "seat", playerId: id, name: id }).table;
    const player = table.players.at(-1);
    if (player) Object.assign(player, { stack, boughtIn: stack });
  }
  return table;
}

export const run = (table: Table, ...commands: (Command | SeatCommand)[]) =>
  commands.reduce((t, c) => apply(t, c).table, table);

export const act = (t: Table, playerId: string, action: Action): Command => ({
  type: "act",
  playerId,
  street: t.hand?.street ?? "done",
  action,
});
