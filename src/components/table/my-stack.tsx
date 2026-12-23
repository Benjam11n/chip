import type { Table } from "~/engine/types.ts";
import { toPlayableChips } from "~/lib/chips.ts";

import { ChipStack } from "./chips.tsx";

/** One player's chips, standing on the edge of whatever is below. */
export function MyStack({ table, playerId }: { table: Table; playerId: string }) {
  const player = table.players.find((p) => p.id === playerId);
  if (!player) return null;
  return (
    <ChipStack
      chips={toPlayableChips(player.stack, table.config.smallBlind)}
      className="h-full w-full"
      minColumns={5}
      minHeight={10}
    />
  );
}
