import { Amount } from "~/components/ui/amount.tsx";
import { waitingOn } from "~/engine/hand.ts";
import { useRoom } from "~/hooks/use-room.ts";
import { useTurnAlert } from "~/hooks/use-turn-alert.ts";
import { formatChips } from "~/lib/format.ts";

import { HandControls } from "./hand-controls.tsx";
import { JoinForm } from "./join-form.tsx";

/** Your side of the table: how much you have, and the one thing to do next. */
export function PlayerPanel() {
  const { table, you } = useRoom();
  const me = table.players.find((p) => p.id === you);
  const myMove = !!you && waitingOn(table).includes(you);
  const bet = (you && table.hand?.bets[you]) || 0;
  useTurnAlert(myMove);

  const notes = [
    myMove ? "Your move" : me?.name,
    table.button === you && "Dealer",
    bet > 0 && `Bet ${formatChips(bet)}`,
  ].filter(Boolean);

  return (
    <section
      aria-label="Your chips"
      className="bg-rise px-5 pt-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:rounded-3xl lg:pb-5"
    >
      {you === undefined ? (
        <div aria-busy className="grid h-32 place-items-center text-dim">
          Finding your seat…
        </div>
      ) : me ? (
        <div className="group space-y-3">
          <div className="flex items-center justify-between gap-4 group-has-data-acting:hidden group-has-data-betting:hidden">
            <p className={myMove ? "font-semibold" : "text-dim"}>{notes.join(" · ")}</p>
            <p className="display text-[28px] leading-none" data-testid="my-stack">
              <Amount value={me.stack} />
            </p>
          </div>
          <HandControls />
        </div>
      ) : (
        <JoinForm />
      )}
    </section>
  );
}
