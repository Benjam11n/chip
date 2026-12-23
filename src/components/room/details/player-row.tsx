import { useState } from "react";

import { Button } from "~/components/ui/button.tsx";
import { handInProgress, isLive } from "~/engine/table.ts";
import type { Player } from "~/engine/types.ts";
import { useRoom } from "~/hooks/use-room.ts";
import { formatChips } from "~/lib/format.ts";

/** Asks before someone goes: it folds their hand, and a player without a phone can't come back. */
function ConfirmLeaving({
  player,
  live,
  onCancel,
}: {
  player: Player;
  live: boolean;
  onCancel: () => void;
}) {
  const { you, send } = useRoom();
  const isMe = player.id === you;
  const their = isMe ? "your" : "their";
  return (
    <div className="mt-3">
      <p className="text-sm text-pretty">
        {isMe ? "Leave the table?" : `Remove ${player.name} from the table?`}{" "}
        <span className="text-dim">
          {live && `This folds ${their} hand. `}
          {isMe ? "Your" : "Their"} chips still count in the final results.
        </span>
      </p>
      <div className="mt-3 flex gap-2">
        <Button onClick={onCancel} size="sm">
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
  );
}

/** What you can do for yourself, or as the host for anyone. */
function PlayerActions({ player }: { player: Player }) {
  const { table, you, isHost, send } = useRoom();
  const [leaving, setLeaving] = useState(false);
  const { hand, config } = table;
  const playing = handInProgress(table);
  const live = playing && !!hand && isLive(hand, player.id);
  if (leaving) {
    return <ConfirmLeaving live={live} onCancel={() => setLeaving(false)} player={player} />;
  }
  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          onClick={() => send({ type: "buyIn", playerId: player.id, amount: config.buyIn })}
          size="sm"
        >
          Buy {formatChips(config.buyIn)} chips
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
          disabled={live && hand?.street === "showdown"}
          onClick={() => setLeaving(true)}
          size="sm"
          variant="danger"
        >
          {player.id === you ? "Leave table" : "Remove"}
        </Button>
      </div>
      {live && <p className="mt-2 text-sm text-dim">New chips are available next hand.</p>}
    </>
  );
}

export function PlayerRow({ player }: { player: Player }) {
  const { table, you, isHost, online } = useRoom();
  const [open, setOpen] = useState(false);
  const isMe = player.id === you;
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
          {(isHost || isMe) && (
            <Button
              aria-expanded={open}
              aria-label={`${open ? "Done editing" : "Edit"} ${player.name}`}
              onClick={() => setOpen(!open)}
              size="sm"
            >
              {open ? "Done" : "Edit"}
            </Button>
          )}
        </div>
      </div>
      {open && <PlayerActions player={player} />}
    </li>
  );
}
