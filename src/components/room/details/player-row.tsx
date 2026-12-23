import { useState } from "react";

import { Button } from "~/components/ui/button.tsx";
import { handInProgress, isLive } from "~/engine/table.ts";
import type { Player } from "~/engine/types.ts";
import { useRoom } from "~/hooks/use-room.ts";
import { formatChips } from "~/lib/format.ts";

export function PlayerRow({ player }: { player: Player }) {
  const { table, you, isHost, online, send } = useRoom();
  const [open, setOpen] = useState(false);
  const isMe = player.id === you;
  const canManage = isHost || isMe;
  const { buyIn } = table.config;
  const playing = handInProgress(table);
  const live = playing && !!table.hand && isLive(table.hand, player.id);
  const notes = [
    player.id === table.hostId && "Host",
    player.sittingOut && "Sitting out",
    !online.includes(player.id) && "No phone connected",
  ].filter(Boolean);

  return (
    <li className="border-b border-line py-3 last:border-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{isMe ? `${player.name} (you)` : player.name}</p>
          <p className="text-sm text-dim">
            In for {formatChips(player.boughtIn)}
            {notes.length > 0 && ` · ${notes.join(" · ")}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-lg display">{formatChips(player.stack)}</span>
          {canManage && (
            <Button aria-expanded={open} onClick={() => setOpen(!open)} size="sm">
              {open ? "Done" : "Edit"}
            </Button>
          )}
        </div>
      </div>
      {open && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            disabled={live}
            onClick={() => send({ type: "buyIn", playerId: player.id, amount: buyIn })}
            size="sm"
          >
            Buy {formatChips(buyIn)}
          </Button>
          <Button
            onClick={() => send({ type: "sitOut", playerId: player.id, value: !player.sittingOut })}
            size="sm"
          >
            {player.sittingOut ? "Deal in" : "Sit out"}
          </Button>
          {isHost && (
            <>
              <Button
                disabled={playing}
                onClick={() => send({ type: "move", playerId: player.id, by: -1 })}
                size="sm"
              >
                Move up
              </Button>
              <Button
                disabled={playing}
                onClick={() => send({ type: "move", playerId: player.id, by: 1 })}
                size="sm"
              >
                Move down
              </Button>
            </>
          )}
          <Button
            onClick={() => send({ type: "leave", playerId: player.id })}
            size="sm"
            variant="danger"
          >
            {isMe ? "Leave table" : "Remove"}
          </Button>
        </div>
      )}
      {open && live && (
        <p className="mt-2 text-sm text-dim">
          Leaving now folds this hand. Chips can be bought once it&apos;s over.
        </p>
      )}
    </li>
  );
}
