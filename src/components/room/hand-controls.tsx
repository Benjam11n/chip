import { type ReactNode, useState } from "react";

import { Button } from "~/components/ui/button.tsx";
import { bettingOptions, waitingOn } from "~/engine/hand.ts";
import type { Hand } from "~/engine/types.ts";
import { useRoom } from "~/hooks/use-room.ts";

import { ActionBar } from "./action-bar.tsx";
import { AwardPot } from "./award-pot.tsx";
import { BetweenHands } from "./between-hands.tsx";
import { UndoButtons } from "./undo-buttons.tsx";
import { WaitingFor } from "./waiting-for.tsx";

/** Lets the host move for someone without a phone, or who has wandered off. */
function ActForSomeone({ ids, onChoose }: { ids: string[]; onChoose: (id: string) => void }) {
  const { nameOf } = useRoom();
  const [open, setOpen] = useState(false);
  const [only] = ids;
  if (!only) return null;
  if (!open) {
    return (
      <Button
        onClick={() => (ids.length === 1 ? onChoose(only) : setOpen(true))}
        size="sm"
        variant="text"
      >
        {ids.length === 1 ? `Act for ${nameOf(only)}` : "Act for others"}
      </Button>
    );
  }
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-2 pb-2">
      <p className="w-full pt-1 text-center text-sm text-dim">Who are you acting for?</p>
      {ids.map((id) => (
        <Button key={id} onClick={() => onChoose(id)} size="sm">
          {nameOf(id)}
        </Button>
      ))}
      <Button onClick={() => setOpen(false)} size="sm" variant="text">
        Cancel
      </Button>
    </div>
  );
}

/** Things you rarely need, kept to one quiet row under the main choice. */
function SecondaryActions({ children }: { children?: ReactNode }) {
  const { connected } = useRoom();
  return (
    <div className="-mx-3 -mb-2 flex flex-wrap items-center justify-center empty:hidden">
      {connected ? (
        <div className="contents group-has-data-betting:hidden">
          {children}
          <UndoButtons />
        </div>
      ) : (
        <output className="py-2 text-sm text-dim">Reconnecting…</output>
      )}
    </div>
  );
}

function Betting({ hand, you }: { hand: Hand; you: string }) {
  const { table, isHost, nameOf, send } = useRoom();
  const [actingFor, setActingFor] = useState<string | null>(null);
  const { street } = hand;
  const waiting = waitingOn(table);
  const others = waiting.filter((id) => id !== you);
  const actor = [actingFor, you].find((id) => id && waiting.includes(id));
  const options = actor && bettingOptions(table, actor);
  // Changes with every decision, so a half-built bet never carries over to the next one.
  const decision = `${hand.number}-${street}-${actor}-${hand.currentBet}`;

  return (
    <>
      {actor && actor !== you && (
        <div className="flex items-center justify-between" data-acting>
          <p className="font-semibold">Acting for {nameOf(actor)}</p>
          <Button onClick={() => setActingFor(null)} size="sm" variant="text">
            Cancel
          </Button>
        </div>
      )}
      {actor && options ? (
        <ActionBar
          key={decision}
          onAct={(action) => {
            send({ type: "act", playerId: actor, street, action });
            setActingFor(null);
          }}
          options={options}
          playerId={actor}
          table={table}
        />
      ) : (
        <WaitingFor names={others.map(nameOf)} />
      )}
      <SecondaryActions>
        {isHost && actor !== actingFor && (
          <ActForSomeone ids={others} key={`${hand.number}-${street}`} onChoose={setActingFor} />
        )}
      </SecondaryActions>
    </>
  );
}

function Showdown({ hand }: { hand: Hand }) {
  const index = hand.pots.findIndex((p) => p.winners.length === 0);
  const pot = hand.pots[index];
  if (!pot) return null;
  const title = hand.pots.length === 1 ? "pot" : index === 0 ? "main pot" : "side pot";
  return (
    <>
      <AwardPot index={index} key={`${hand.number}-${index}`} pot={pot} title={title} />
      <SecondaryActions />
    </>
  );
}

/** The one thing to do next, whatever stage the hand is at. */
export function HandControls() {
  const { table, you } = useRoom();
  const { hand } = table;
  return (
    <div className="space-y-2">
      {!you || !hand || hand.street === "done" ? (
        <>
          <BetweenHands />
          <SecondaryActions />
        </>
      ) : hand.street === "showdown" ? (
        <Showdown hand={hand} />
      ) : (
        <Betting hand={hand} you={you} />
      )}
    </div>
  );
}
