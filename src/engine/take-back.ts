import { apply } from "./apply.ts";
import { RuleError } from "./rules.ts";
import type { Command, LogEvent, Table } from "./types.ts";

/** One step that can be undone: the table before it, the command, and who gave it. */
export type Move = { before: Table; command: Command; by: string; event?: LogEvent };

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
): { table: Table; moves: Move[] } | null {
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
  return { table, moves: kept };
}
