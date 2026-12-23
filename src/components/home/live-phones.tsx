import { useEffect, useRef, useState } from "react";

import { ActionButtons } from "~/components/room/action-buttons.tsx";
import { WaitingFor } from "~/components/room/waiting-for.tsx";
import { MyStack } from "~/components/table/my-stack.tsx";
import { Opponents } from "~/components/table/opponents.tsx";
import { Pot } from "~/components/table/pot.tsx";
import { Amount } from "~/components/ui/amount.tsx";
import { buttonClass } from "~/components/ui/button.tsx";
import { bettingOptions, waitingOn } from "~/engine/hand.ts";
import type { Table } from "~/engine/types.ts";

import { demoFrames } from "./demo-hand.ts";

/** Start where Jules has just bet and the others have to answer. */
const FIRST_FRAME = 10;
const FRAME_MS = 1800;

function Controls({ table, player }: { table: Table; player: string }) {
  const { hand } = table;
  const options = bettingOptions(table, player);
  if (options) return <ActionButtons opening={hand?.currentBet === 0} options={options} />;
  if (hand?.street === "showdown") {
    return <p className="flex h-14 items-center text-[17px] text-dim">Show your cards</p>;
  }
  const waiting = waitingOn(table);
  if (waiting.length > 0) return <WaitingFor names={waiting} />;
  return <div className={`${buttonClass("primary", "lg")} w-full`}>Deal the next hand</div>;
}

/** The real room, drawn for one of the demo's players. */
function Phone({ table, player, className }: { table: Table; player: string; className: string }) {
  const stack = table.players.find((p) => p.id === player)?.stack ?? 0;
  return (
    <div
      className={`flex h-[34rem] w-[18rem] shrink-0 flex-col overflow-hidden rounded-[2.75rem] bg-ground shadow-2xl ring-8 shadow-black/40 ring-well sm:w-[20rem] ${className}`}
    >
      <div className="px-2 pt-7">
        <Opponents table={table} viewer={player} />
      </div>
      <div className="@container-[size] grid flex-1 place-items-center">
        <Pot table={table} />
      </div>
      <div className="h-24 px-5">
        <MyStack playerId={player} table={table} />
      </div>
      <div className="space-y-3 border-t border-line bg-rise px-4 pt-3 pb-6">
        <div className="flex items-center justify-between">
          <p className="font-semibold">{player}</p>
          <p className="display text-[26px] leading-none">
            <Amount value={stack} />
          </p>
        </div>
        <Controls player={player} table={table} />
      </div>
    </div>
  );
}

/** One hand on three phones. It plays only while someone can see it. */
export function LivePhones() {
  const [frame, setFrame] = useState(FIRST_FRAME);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearInterval(timer);
        if (!entry?.isIntersecting) return;
        timer = setInterval(() => setFrame((f) => (f + 1) % demoFrames.length), FRAME_MS);
      },
      { threshold: 0.3 },
    );
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, []);

  const table = demoFrames[frame];
  if (!table) return null;
  return (
    <div aria-hidden className="flex justify-center overflow-clip py-10" inert ref={ref}>
      <Phone
        className="-mr-40 origin-bottom scale-90 -rotate-4 sm:-mr-24 lg:mr-0"
        player="Jules"
        table={table}
      />
      <Phone className="z-10" player="Maya" table={table} />
      <Phone
        className="-ml-40 origin-bottom scale-90 rotate-4 sm:-ml-24 lg:ml-0"
        player="Sam"
        table={table}
      />
    </div>
  );
}
