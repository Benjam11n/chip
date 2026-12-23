import { RuleError } from "~/engine/rules.ts";
import type { Command, Table } from "~/engine/types.ts";

/** Who may do what. The engine separately checks that the move itself is legal. */
export function authorize(table: Table, actor: string, command: Command) {
  const isHost = table.hostId === actor;
  switch (command.type) {
    case "deal":
    case "award":
      return;
    case "act":
    case "buyIn":
    case "sitOut":
    case "leave":
      if (isHost || command.playerId === actor) return;
      throw new RuleError("Only the host can do that for someone else.");
    default:
      if (!isHost) throw new RuleError("Only the host can do that.");
  }
}
