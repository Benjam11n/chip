import { useState } from "react";

import { Button } from "~/components/ui/button.tsx";
import { handInProgress, isLive } from "~/engine/table.ts";
import type { Player } from "~/engine/types.ts";
import { useRoom } from "~/hooks/use-room.ts";
import { formatChips } from "~/lib/format.ts";

export function PlayerRow({ player }: { player: Player }) {
  const { table, you, isHost, online, send } = useRoom();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const isMe = player.id === you;
  const canManage = isHost || isMe;
  const { buyIn } = table.config;
  const playing = handInProgress(table);
  const live = playing && !!table.hand && isLive(table.hand, player.id);
  const notes = [
    player.id === table.hostId && "Host",
    player.pendingChips && `+${formatChips(player.pendingChips)} next hand`,
    player.sittingOut && "Sitting out",
    !online.includes(player.id) && "Offline",
  ].filter(Boolean);

  return (
    <li className="border-b border-line py-3 last:border-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{isMe ? `${player.name} (you)` : player.name}</p>
          <p className="text-sm text-dim">
            Buy-in {formatChips(player.boughtIn)}
            {notes.length > 0 && ` · ${notes.join(" · ")}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-lg display">{formatChips(player.stack)}</span>
          {canManage && (
            <Button
              aria-expanded={open}
              aria-label={`${open ? "Done editing" : "Edit"} ${player.name}`}
              onClick={() => {
                setOpen(!open);
                setLeaving(false);
              }}
              size="sm"
            >
              {open ? "Done" : "Edit"}
            </Button>
          )}
        </div>
      </div>
      {open && leaving && (
        <div className="mt-3">
          <p className="text-sm text-pretty">
            {isMe ? "Leave the table?" : `Remove ${player.name} from the table?`}{" "}
            <span className="text-dim">
              {live && `This folds ${isMe ? "your" : "their"} hand. `}
              {isMe ? "Your" : "Their"} chips still count in the final results.
            </span>
          </p>
          <div className="mt-3 flex gap-2">
            <Button onClick={() => setLeaving(false)} size="sm">
              Cancel
            </Button>
            <Button
              onClick={() => send({ type: "leave", playerId: player.id })}
              size="sm"
              variant="danger"
            >
              {isMe ? "Yes, leave" : "Yes, remove"}
            </Button>
          </div>
        </div>
      )}
      {open && !leaving && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            onClick={() => send({ type: "buyIn", playerId: player.id, amount: buyIn })}
            size="sm"
          >
            Buy {formatChips(buyIn)} chips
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
            disabled={live && table.hand?.street === "showdown"}
            onClick={() => setLeaving(true)}
            size="sm"
            variant="danger"
          >
            {isMe ? "Leave table" : "Remove"}
          </Button>
        </div>
      )}
      {open && !leaving && live && (
        <p className="mt-2 text-sm text-dim">New chips are available next hand.</p>
      )}
    </li>
  );
}
