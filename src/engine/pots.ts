import { livePlayers } from "./table.ts";
import type { Hand, Pot, Table } from "./types.ts";

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0);

/**
 * Splits the chips into a main pot and side pots. Each distinct amount a live
 * player has in is a layer that only players in for at least that much can win.
 */
export function buildPots(hand: Hand): Pot[] {
  const live = livePlayers(hand);
  const levels = [...new Set(live.map((id) => hand.committed[id] ?? 0))].toSorted((a, b) => a - b);
  let floor = 0;
  const pots = levels.map((level, i) => {
    // A folded player can be in for more than anyone left; those chips join the last pot.
    const cap = i === levels.length - 1 ? Infinity : level;
    const amount = sum(
      Object.values(hand.committed).map((chips) => Math.max(0, Math.min(chips, cap) - floor)),
    );
    floor = level;
    return {
      amount,
      eligible: live.filter((id) => (hand.committed[id] ?? 0) >= level),
      winners: [],
    };
  });
  return pots.filter((pot) => pot.amount > 0);
}

/** Splits a pot; odd chips go one each to winners nearest the left of the button. */
export function splitPot(pot: Pot, order: string[]): Record<string, number> {
  const winners = order.filter((id) => pot.winners.includes(id));
  const share = Math.floor(pot.amount / winners.length);
  const odd = pot.amount % winners.length;
  return Object.fromEntries(winners.map((id, i) => [id, share + (i < odd ? 1 : 0)]));
}

/** What each winner has been paid so far, across every pot of the hand. */
export function winnings(hand: Hand): Record<string, number> {
  const total: Record<string, number> = {};
  for (const pot of hand.pots.filter((p) => p.winners.length > 0)) {
    for (const [id, amount] of Object.entries(splitPot(pot, hand.order))) {
      total[id] = (total[id] ?? 0) + amount;
    }
  }
  return total;
}

/** Chips in the middle right now: zero once the pots are paid. */
export function potInPlay(table: Table): number {
  const { hand } = table;
  if (!hand || hand.street === "done") return 0;
  if (hand.street !== "showdown") return sum(Object.values(hand.committed));
  return sum(hand.pots.filter((p) => p.winners.length === 0).map((p) => p.amount));
}
