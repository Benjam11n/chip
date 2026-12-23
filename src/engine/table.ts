import { rule } from "./rules.ts";
import type { Hand, Player, Table, TableConfig } from "./types.ts";

export const MAX_PLAYERS = 10;
export const MAX_NAME_LENGTH = 16;
export const MAX_TABLE_NAME_LENGTH = 32;
/** The largest blind or buy-in anyone may set. */
export const MAX_STAKE = 1e8;

export function createTable(config: TableConfig, hostId: string): Table {
  return {
    config,
    hostId,
    players: [],
    button: null,
    handCount: 0,
    hand: null,
    ended: false,
  };
}

/** What is wrong with these stakes, or null when they are playable. */
export function stakesProblem(stakes: Pick<TableConfig, "smallBlind" | "bigBlind" | "buyIn">) {
  if (stakes.smallBlind > stakes.bigBlind) {
    return "The small blind can’t be bigger than the big blind.";
  }
  if (stakes.buyIn < stakes.bigBlind) return "The buy-in must cover at least one big blind.";
  return null;
}

export function findPlayer(table: Table, id: string): Player {
  const player = table.players.find((p) => p.id === id);
  rule(player, "That player isn’t at this table.");
  return player;
}

export const seated = (table: Table) => table.players.filter((p) => !p.left);

export const canBeDealt = (table: Table) =>
  seated(table).filter((p) => p.stack > 0 && !p.sittingOut);

/** Most chips first, including anyone who left early. */
export const standings = (table: Table) => table.players.toSorted((a, b) => b.stack - a.stack);

/** A hand is running until every pot has been paid out. */
export const handInProgress = (table: Table) => !!table.hand && table.hand.street !== "done";

/** Still in the hand: dealt in and not folded. */
export const isLive = (hand: Hand, id: string) =>
  hand.order.includes(id) && !hand.folded.includes(id);

export const livePlayers = (hand: Hand) => hand.order.filter((id) => !hand.folded.includes(id));
