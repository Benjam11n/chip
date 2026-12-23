import type { ReactNode } from "react";

import { BetMarker } from "~/components/table/bet-marker.tsx";
import { ChipStack } from "~/components/table/chips.tsx";
import { toPlayableChips } from "~/lib/chips.ts";
import { formatChips } from "~/lib/format.ts";

function Reason({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <li>
      <div aria-hidden className="flex items-end lg:h-36">
        {children}
      </div>
      <h3 className="display mt-6 text-2xl">{title}</h3>
      <p className="mt-2 max-w-sm text-lg text-pretty text-dim">{body}</p>
    </li>
  );
}

const PLAYERS = [
  { name: "Priya", isIn: true },
  { name: "Sam", isIn: false },
  { name: "Jules", isIn: true },
  { name: "Omar", isIn: false },
];

function PotExample({ name, amount }: { name: string; amount: number }) {
  return (
    <div>
      <ChipStack chips={toPlayableChips(amount, 25)} className="h-14 w-auto" />
      <p className="mt-3 text-sm text-dim">{name}</p>
      <p className="display text-3xl leading-tight">{formatChips(amount)}</p>
    </div>
  );
}

/** What people ask before trusting a phone with their chips. */
export function Reasons() {
  return (
    <ul className="grid gap-14 lg:grid-cols-3 lg:gap-12">
      <Reason
        body="Bet whenever you’re ready. The round moves on once everyone is in."
        title="No waiting for turns"
      >
        <div className="flex gap-5">
          {PLAYERS.map(({ name, isIn }) => (
            <div className="text-center" key={name}>
              <div className="size-14">
                <BetMarker bet={isIn ? 50 : 0} status={isIn ? "in" : "waiting"} />
              </div>
              <p className={`mt-2 text-sm ${isIn ? "" : "font-semibold"}`}>{name}</p>
            </div>
          ))}
        </div>
      </Reason>
      <Reason
        body="Someone’s all in? Chip splits the pots. You just tap who won."
        title="Side pots, sorted"
      >
        <div className="flex items-end gap-10">
          <PotExample amount={400} name="Main pot" />
          <PotExample amount={250} name="Side pot" />
        </div>
      </Reason>
      <Reason
        body="The host can act for anyone who doesn’t have one, and undo mistakes."
        title="Play without a phone"
      >
        <div className="flex items-center gap-4">
          <span className="display grid size-14 place-items-center rounded-full bg-control text-xl">
            G
          </span>
          <div>
            <p className="text-lg font-semibold">Gus</p>
            <p className="text-dim">Added by the host</p>
          </div>
        </div>
      </Reason>
    </ul>
  );
}
