import type { ReactNode } from "react";

import { ChipStack } from "~/components/table/chips.tsx";
import { InMark } from "~/components/table/marks.tsx";
import { toPlayableChips } from "~/lib/chips.ts";
import { formatChips } from "~/lib/format.ts";

function Reason({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <li>
      <div aria-hidden className="flex h-36 items-end">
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
        body="Bet whenever you're ready. The round moves on once everyone is in."
        title="No waiting for turns"
      >
        <div className="flex max-w-60 flex-wrap gap-2">
          {PLAYERS.map(({ name, isIn }) => (
            <span
              className={`flex h-11 items-center gap-2 rounded-full px-5 font-semibold ${isIn ? "bg-fg text-ground" : "bg-control"}`}
              key={name}
            >
              {name}
              {isIn && <InMark />}
            </span>
          ))}
        </div>
      </Reason>
      <Reason
        body="Someone's all in? Chip splits the pots. You just tap who won."
        title="Side pots, sorted"
      >
        <div className="flex items-end gap-10">
          <PotExample amount={400} name="Main pot" />
          <PotExample amount={250} name="Side pot" />
        </div>
      </Reason>
      <Reason
        body="The host can play for anyone without a phone, and undo a slip."
        title="Flat battery? Still in"
      >
        <div className="flex items-center gap-4">
          <span className="display grid size-14 place-items-center rounded-full bg-control text-xl">
            G
          </span>
          <div>
            <p className="text-lg font-semibold">Gus</p>
            <p className="text-dim">No phone connected</p>
          </div>
        </div>
      </Reason>
    </ul>
  );
}
