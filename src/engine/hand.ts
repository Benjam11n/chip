import { buildPots, splitPot } from "./pots.ts";
import { isChips, rule } from "./rules.ts";
import { canBeDealt, findPlayer, handInProgress, isLive, livePlayers } from "./table.ts";
import type { Action, Hand, LogEvent, Street, Table } from "./types.ts";

/** Chips a player must add to stay in. Nobody has to cover more than an opponent can. */
function amountToCall(table: Table, hand: Hand, id: string): number {
  const others = livePlayers(hand).filter((o) => o !== id);
  const someoneCanAct = others.some((o) => findPlayer(table, o).stack > 0);
  const target = someoneCanAct
    ? hand.currentBet
    : Math.max(0, ...others.map((o) => hand.bets[o] ?? 0));
  return Math.max(0, target - (hand.bets[id] ?? 0));
}

function mustAct(table: Table, hand: Hand, id: string): boolean {
  if (!isLive(hand, id) || findPlayer(table, id).stack === 0) return false;
  if (amountToCall(table, hand, id) > 0) return true;
  const contested = livePlayers(hand).some((o) => o !== id && findPlayer(table, o).stack > 0);
  return contested && !hand.acted.includes(id);
}

/** Everyone who still has to act this street. They may go in any order. */
export function waitingOn(table: Table): string[] {
  const { hand } = table;
  if (!hand || hand.street === "showdown" || hand.street === "done") return [];
  return hand.order.filter((id) => mustAct(table, hand, id));
}

/** `in` means still playing, with nothing left to do until the next street or a raise. */
export type RoundStatus = "waiting" | "in" | "folded";

/** Where someone who was dealt in stands this round. */
export function roundStatus(table: Table, hand: Hand, id: string): RoundStatus {
  if (!isLive(hand, id)) return "folded";
  return waitingOn(table).includes(id) ? "waiting" : "in";
}

export type BettingOptions = {
  canCheck: boolean;
  /** Chips needed to call, capped at the player's stack. */
  call: number;
  /** This street's total after calling. */
  callTo: number;
  /** Street totals a raise may reach, or null when raising isn't allowed. */
  raise: { min: number; max: number } | null;
};

export function bettingOptions(table: Table, id: string): BettingOptions | null {
  const { hand } = table;
  if (!hand || !waitingOn(table).includes(id)) return null;
  const { stack } = findPlayer(table, id);
  const bet = hand.bets[id] ?? 0;
  const toCall = amountToCall(table, hand, id);
  const max = bet + stack;
  const opponents = livePlayers(hand).some((o) => o !== id && findPlayer(table, o).stack > 0);
  // A short all-in doesn't reopen the betting for someone who has already acted.
  const reopened = !hand.acted.includes(id) || hand.currentBet - bet >= hand.minRaise;
  return {
    canCheck: toCall === 0,
    call: Math.min(toCall, stack),
    callTo: bet + Math.min(toCall, stack),
    raise:
      opponents && reopened && max > hand.currentBet
        ? { min: Math.min(hand.currentBet + hand.minRaise, max), max }
        : null,
  };
}

const NEXT_STREET: Partial<Record<Street, Street>> = {
  preflop: "flop",
  flop: "turn",
  turn: "river",
  river: "showdown",
};

/** Moves chips from a stack into the hand, up to all of them. Returns what was paid. */
function pay(table: Table, hand: Hand, id: string, amount: number): number {
  const player = findPlayer(table, id);
  const paid = Math.min(amount, player.stack);
  player.stack -= paid;
  hand.bets[id] = (hand.bets[id] ?? 0) + paid;
  hand.committed[id] = (hand.committed[id] ?? 0) + paid;
  return paid;
}

function payPot(table: Table, hand: Hand, potIndex: number, log: LogEvent[]) {
  const pot = hand.pots[potIndex];
  if (!pot) return;
  for (const [id, amount] of Object.entries(splitPot(pot, hand.order))) {
    findPlayer(table, id).stack += amount;
    log.push({ kind: "won", playerId: id, amount });
  }
}

function finishBetting(table: Table, hand: Hand, log: LogEvent[]) {
  // Hand back whatever nobody could match, so it never shows up as a pot.
  const [top, second] = Object.entries(hand.committed).toSorted((a, b) => b[1] - a[1]);
  if (top && second && top[1] > second[1] && isLive(hand, top[0])) {
    const excess = top[1] - second[1];
    hand.committed[top[0]] = second[1];
    findPlayer(table, top[0]).stack += excess;
    log.push({ kind: "returned", playerId: top[0], amount: excess });
  }
  hand.pots = buildPots(hand);
  hand.bets = {};
  hand.startedStreet = livePlayers(hand);
  hand.street = "showdown";
  hand.pots.forEach((pot, i) => {
    if (pot.eligible.length !== 1) return;
    pot.winners = pot.eligible;
    payPot(table, hand, i, log);
  });
  if (hand.pots.every((pot) => pot.winners.length > 0)) hand.street = "done";
}

/** Moves to the next street once everyone still in has matched the bet. */
function closeStreet(table: Table, hand: Hand, log: LogEvent[]) {
  if (livePlayers(hand).length === 1) return finishBetting(table, hand, log);
  if (waitingOn(table).length > 0) return;

  const street = NEXT_STREET[hand.street];
  const canBet = livePlayers(hand).filter((id) => findPlayer(table, id).stack > 0).length > 1;
  if (!street || street === "showdown" || !canBet) return finishBetting(table, hand, log);

  hand.street = street;
  hand.bets = {};
  hand.startedStreet = livePlayers(hand);
  hand.acted = [];
  hand.currentBet = 0;
  hand.minRaise = table.config.bigBlind;
  log.push({ kind: "street", street });
}

export function deal(table: Table, log: LogEvent[]) {
  rule(!table.ended, "This game has ended.");
  rule(!handInProgress(table), "Finish this hand first.");
  const ready = new Set(canBeDealt(table).map((p) => p.id));
  rule(ready.size >= 2, "You need at least two players with chips.");

  const ids = table.players.map((p) => p.id);
  const after = ids.indexOf(table.button ?? "") + 1;
  const button = [...ids.slice(after), ...ids.slice(0, after)].find((id) => ready.has(id));
  rule(button, "You need at least two players with chips.");
  const first = ids.indexOf(button) + 1;
  const order = [...ids.slice(first), ...ids.slice(0, first)].filter((id) => ready.has(id));

  const { smallBlind, bigBlind } = table.config;
  table.button = button;
  table.handCount += 1;
  const hand: Hand = {
    number: table.handCount,
    street: "preflop",
    order,
    button,
    bets: {},
    committed: {},
    folded: [],
    startedStreet: order,
    acted: [],
    currentBet: bigBlind,
    minRaise: bigBlind,
    pots: [],
  };
  table.hand = hand;
  log.push({ kind: "dealt", amount: hand.number });

  // Heads-up, the button posts the small blind.
  const [small, big] = order.length === 2 ? [order[1], order[0]] : [order[0], order[1]];
  if (!small || !big) return;
  log.push({ kind: "blind", playerId: small, amount: pay(table, hand, small, smallBlind) });
  log.push({ kind: "blind", playerId: big, amount: pay(table, hand, big, bigBlind) });
  closeStreet(table, hand, log);
}

export function act(table: Table, id: string, street: Street, action: Action, log: LogEvent[]) {
  const { hand } = table;
  rule(hand?.street === street, "The round has moved on. Look again before you act.");
  const options = bettingOptions(table, id);
  rule(options, "You’re already in. Wait for the others.");
  const player = findPlayer(table, id);
  const bet = hand.bets[id] ?? 0;

  if (action.type === "fold") {
    hand.folded.push(id);
    log.push({ kind: "folded", playerId: id });
  } else if (action.type === "check") {
    rule(options.canCheck, `You need to call ${options.call.toLocaleString("en-US")} or fold.`);
    log.push({ kind: "checked", playerId: id });
  } else if (action.type === "call") {
    rule(!options.canCheck, "There’s nothing to call.");
    // Someone may have raised a moment ago. Take only what was agreed to, then ask again.
    const amount = pay(table, hand, id, Math.min(action.to - bet, options.call));
    rule(amount > 0, "The bet has changed. Look again before you act.");
    log.push({ kind: player.stack === 0 ? "allIn" : "called", playerId: id, amount });
  } else {
    const { to } = action;
    rule(options.raise, "You can only call or fold here.");
    rule(isChips(to), "Bet a whole number of chips.");
    rule(to <= options.raise.max, "You don’t have that many chips.");
    rule(to >= options.raise.min, `The minimum is ${options.raise.min.toLocaleString("en-US")}.`);
    const opening = hand.currentBet === 0;
    pay(table, hand, id, to - bet);
    // An all-in below the minimum keeps the previous raise size.
    hand.minRaise = Math.max(hand.minRaise, to - hand.currentBet);
    hand.currentBet = to;
    const kind = player.stack === 0 ? "allIn" : opening ? "bet" : "raised";
    log.push({ kind, playerId: id, amount: to });
  }

  const answered = amountToCall(table, hand, id) === 0;
  if (answered && !hand.acted.includes(id)) hand.acted.push(id);
  closeStreet(table, hand, log);
}

export function award(table: Table, potIndex: number, winners: string[], log: LogEvent[]) {
  const { hand } = table;
  const pot = hand?.pots[potIndex];
  rule(hand?.street === "showdown" && pot, "There’s no pot to award.");
  rule(pot.winners.length === 0, "That pot has already been awarded.");
  const unique = [...new Set(winners)];
  rule(unique.length > 0, "Choose who won.");
  rule(
    unique.every((id) => pot.eligible.includes(id)),
    "That player can’t win this pot.",
  );
  pot.winners = unique;
  log.push({ kind: "awarded", potIndex, amount: pot.amount, winners: unique });
  payPot(table, hand, potIndex, log);
  if (hand.pots.every((p) => p.winners.length > 0)) hand.street = "done";
}

/** Folds for someone who is walking away. */
export function foldOnLeaving(table: Table, hand: Hand, id: string, log: LogEvent[]) {
  rule(hand.street !== "showdown", "Award the pot before leaving.");
  hand.folded.push(id);
  log.push({ kind: "folded", playerId: id });
  closeStreet(table, hand, log);
}
