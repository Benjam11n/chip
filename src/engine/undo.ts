import { apply } from "./apply.ts";
import { RuleError } from "./rules.ts";
import type { Command, LogEvent, SeatCommand, Table } from "./types.ts";

/** One step that can be undone: the table before it, the command, and who gave it. */
export type Move = { before: Table; command: Command; by: string; event?: LogEvent };

const MAX_MOVES = 40;

/** Adds chips bought since to a table from before the purchase, so undoing never loses them. */
function keepPurchase(move: Move, playerId: string, amount: number) {
  const player = move.before.players.find((p) => p.id === playerId);
  if (!player) return;
  player.boughtIn += amount;
  if (move.command.type === "deal") player.stack += amount;
  else player.pendingChips = (player.pendingChips ?? 0) + amount;
}

/**
 * The moves that can still be undone once `command` has turned `before` into `after`. Only play is
 * undone: arrivals, sitting out and purchases survive it, and anything else settles what came before.
 */
export function rememberMove(
  moves: Move[],
  {
    before,
    after,
    command,
    by,
    log,
  }: {
    before: Table;
    after: Table;
    command: Command | SeatCommand;
    by: string;
    log: LogEvent[];
  },
): Move[] {
  switch (command.type) {
    case "deal":
    case "act":
    case "award":
      return [...moves, { before, command, by, event: log[0] }].slice(-MAX_MOVES);
    case "seat":
    case "sitOut":
      return moves.map((move) => ({ ...move, before: apply(move.before, command).table }));
    case "buyIn": {
      // Chips bought between hands or after folding are already in play.
      if (log[0]?.kind !== "queued") return [];
      // Moves from earlier hands go. The deal of this one stays, though it was made before it.
      const thisHand = structuredClone(moves).filter(
        (move) =>
          move.before.handCount === after.handCount ||
          (move.command.type === "deal" && move.before.handCount === after.handCount - 1),
      );
      for (const move of thisHand) keepPurchase(move, command.playerId, command.amount);
      return thisHand;
    }
    default:
      return [];
  }
}

/** Whether everyone except `playerId` is exactly where they were. */
function othersUntouched(a: Table, b: Table, playerId: string | null): boolean {
  if (a.hand?.number !== b.hand?.number || a.hand?.street !== b.hand?.street) return false;
  return a.players.every((player, i) => {
    if (player.id === playerId) return true;
    const folded = [a, b].map((table) => table.hand?.folded.includes(player.id));
    return player.stack === b.players[i]?.stack && folded[0] === folded[1];
  });
}

/**
 * Removes someone's latest move and keeps everything others have done since.
 * Null when that isn't possible, because the others were answering it.
 */
export function takeBack(
  moves: Move[],
  now: Table,
  by: string,
): { table: Table; moves: Move[]; removed: Move } | null {
  const index = moves.findLastIndex((move) => move.by === by);
  const removed = moves[index];
  if (!removed) return null;

  const later = moves.slice(index + 1);
  const { command } = removed;
  if (later.length > 0 && command.type === "act" && command.action.type === "raise") return null;

  const kept = moves.slice(0, index);
  let table = removed.before;
  for (const move of later) {
    kept.push({ ...move, before: table });
    try {
      table = apply(table, move.command).table;
    } catch (error) {
      if (error instanceof RuleError) return null;
      throw error;
    }
  }
  const playerId = command.type === "act" ? command.playerId : null;
  if (later.length > 0 && !othersUntouched(table, now, playerId)) return null;
  return { table, moves: kept, removed };
}
