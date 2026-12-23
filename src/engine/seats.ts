import { foldOnLeaving } from "./hand.ts";
import { isChips, rule } from "./rules.ts";
import {
  findPlayer,
  handInProgress,
  isLive,
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  seated,
} from "./table.ts";
import type { LogEvent, Table } from "./types.ts";

const MAX_STACK = 1e9;

export function leave(table: Table, id: string, log: LogEvent[]) {
  const player = findPlayer(table, id);
  rule(!player.left, "That player has already left.");
  const { hand } = table;
  if (hand && handInProgress(table) && isLive(hand, id)) foldOnLeaving(table, hand, id, log);
  player.left = true;
  log.push({ kind: "left", playerId: id });
  if (table.hostId === id) table.hostId = seated(table)[0]?.id ?? id;
}

export function seat(table: Table, id: string, rawName: string, log: LogEvent[]) {
  const name = rawName.trim();
  rule(!table.ended, "This game has ended.");
  rule(
    name.length > 0 && name.length <= MAX_NAME_LENGTH,
    `Use a name between 1 and ${MAX_NAME_LENGTH} characters.`,
  );
  rule(
    !seated(table).some((p) => p.id !== id && p.name.toLowerCase() === name.toLowerCase()),
    "Someone at the table already has that name.",
  );
  const existing = table.players.find((p) => p.id === id);
  rule(!existing || existing.left, "You’re already at this table.");
  rule(seated(table).length < MAX_PLAYERS, "This table is full.");
  if (existing) {
    Object.assign(existing, { name, left: false, sittingOut: false });
  } else {
    const { buyIn } = table.config;
    table.players.push({
      id,
      name,
      stack: buyIn,
      boughtIn: buyIn,
      sittingOut: false,
      left: false,
    });
  }
  // Whoever sits down at an abandoned table takes it over.
  if (!seated(table).some((p) => p.id === table.hostId)) table.hostId = id;
  log.push({ kind: "joined", playerId: id });
}

export function move(table: Table, id: string, by: 1 | -1) {
  rule(!handInProgress(table), "Move seats between hands.");
  // Skip over people who have left, since nobody can see their seats.
  const here = seated(table);
  const from = here.findIndex((p) => p.id === id);
  const other = here[(from + by + here.length) % here.length];
  rule(from >= 0 && other, "That player isn’t at this table.");
  const a = table.players.findIndex((p) => p.id === id);
  const b = table.players.indexOf(other);
  [table.players[a], table.players[b]] = [other, findPlayer(table, id)];
}

export function buyChips(table: Table, id: string, amount: number, log: LogEvent[]) {
  const player = findPlayer(table, id);
  const { hand } = table;
  rule(!table.ended, "This game has ended.");
  rule(isChips(amount), "Buy a whole number of chips.");
  rule(!player.left, "That player has left.");
  const pending = player.pendingChips ?? 0;
  rule(player.stack + pending + amount <= MAX_STACK, "That’s too many chips.");
  const deferred = hand && handInProgress(table) && isLive(hand, id);
  if (deferred) player.pendingChips = pending + amount;
  else player.stack += amount;
  player.boughtIn += amount;
  log.push({ kind: deferred ? "queued" : "bought", playerId: id, amount });
}
