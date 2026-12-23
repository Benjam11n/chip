import { act, award, deal } from "./hand.ts";
import { isChips, rule } from "./rules.ts";
import { buyChips, leave, move, seat } from "./seats.ts";
import { findPlayer, handInProgress } from "./table.ts";
import type { Command, LogEvent, SeatCommand, Table } from "./types.ts";

function setBlinds(table: Table, smallBlind: number, bigBlind: number, log: LogEvent[]) {
  rule(isChips(smallBlind) && isChips(bigBlind), "Blinds must be whole chips.");
  rule(smallBlind <= bigBlind, "The small blind can’t be bigger than the big blind.");
  rule(!handInProgress(table), "Change blinds between hands.");
  Object.assign(table.config, { smallBlind, bigBlind });
  log.push({ kind: "blinds", smallBlind, bigBlind });
}

function setEnded(table: Table, ended: boolean, log: LogEvent[]) {
  rule(!handInProgress(table), "Finish this hand first.");
  table.ended = ended;
  log.push({ kind: ended ? "ended" : "reopened" });
}

function run(table: Table, command: Command | SeatCommand, log: LogEvent[]): void {
  switch (command.type) {
    case "deal":
      return deal(table, log);
    case "act":
      return act(table, command.playerId, command.street, command.action, log);
    case "award":
      return award(table, command.potIndex, command.winners, log);
    case "seat":
      return seat(table, command.playerId, command.name, log);
    case "leave":
      return leave(table, command.playerId, log);
    case "move":
      move(table, command.playerId, command.by);
      log.push({ kind: "moved", playerId: command.playerId, by: command.by });
      return;
    case "buyIn":
      return buyChips(table, command.playerId, command.amount, log);
    case "sitOut":
      findPlayer(table, command.playerId).sittingOut = command.value;
      log.push({ kind: command.value ? "satOut" : "returnedToPlay", playerId: command.playerId });
      return;
    case "blinds":
      return setBlinds(table, command.smallBlind, command.bigBlind, log);
    case "end":
      return setEnded(table, command.value, log);
  }
}

/** Applies one command. Pure: returns a new table and what happened, or throws `RuleError`. */
export function apply(
  before: Table,
  command: Command | SeatCommand,
): { table: Table; log: LogEvent[] } {
  const table = structuredClone(before);
  const log: LogEvent[] = [];
  run(table, command, log);
  // Includes folds, departures and automatic payouts, as well as manual awards.
  if (handInProgress(before) && !handInProgress(table)) {
    for (const player of table.players) {
      if (!player.pendingChips) continue;
      player.stack += player.pendingChips;
      delete player.pendingChips;
    }
  }
  return { table, log };
}
