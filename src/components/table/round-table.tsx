import { Amount } from "~/components/ui/amount.tsx";
import { roundStatus } from "~/engine/hand.ts";
import { winnings } from "~/engine/pots.ts";
import { handInProgress, seated } from "~/engine/table.ts";
import type { Player, Table } from "~/engine/types.ts";
import { toFewestChips } from "~/lib/chips.ts";
import { formatChips } from "~/lib/format.ts";

import { ChipStack } from "./chips.tsx";
import { DealerMark, InMark } from "./marks.tsx";
import { Pot } from "./pot.tsx";

type Point = { x: number; y: number };

/** Bends a circle towards a rounded rectangle. */
const pushOut = (n: number) => Math.sign(n) * Math.abs(n) ** 0.72;

/** Seats run clockwise from the bottom, from -1 to 1 on each axis. */
function seatPoint(index: number, count: number): Point {
  const angle = (index / count) * 2 * Math.PI;
  return { x: -pushOut(Math.sin(angle)), y: pushOut(Math.cos(angle)) };
}

const place = ({ x, y }: Point, reach: number) => ({
  left: `${50 + x * 50 * reach}%`,
  top: `${50 + y * 50 * reach}%`,
});

const PLACED = "absolute -translate-1/2 transition-[left,top,opacity] duration-500 ease-out";

function Seat({ player, table }: { player: Player; table: Table }) {
  const { hand } = table;
  const playing = handInProgress(table);
  const out = playing
    ? !hand?.order.includes(player.id) || hand.folded.includes(player.id)
    : player.sittingOut || player.stack === 0;
  return (
    <div className={`w-52 text-center transition-opacity duration-300 ${out ? "opacity-35" : ""}`}>
      <p className="flex items-center justify-center gap-2 text-2xl leading-tight">
        <span className="truncate">{player.name}</span>
        {playing && hand && !out && roundStatus(table, hand, player.id) === "in" && <InMark />}
        {table.button === player.id && <DealerMark />}
      </p>
      <p className="display text-4xl leading-tight">
        {playing && !out && player.stack === 0 ? (
          <span className="text-heart">All in</span>
        ) : (
          <Amount value={player.stack} />
        )}
      </p>
    </div>
  );
}

/** Everyone where they are really sitting, for a big screen. */
export function RoundTable({ table }: { table: Table }) {
  const players = seated(table);
  const { hand } = table;
  const won = hand?.street === "done" ? winnings(hand) : {};
  return (
    <div className="relative size-full">
      <div className="absolute inset-x-28 inset-y-12">
        <div className="@container-[size] absolute inset-0 grid place-items-center">
          <Pot table={table} />
        </div>
        {players.map((player, i) => {
          const point = seatPoint(i, Math.max(players.length, 2));
          const bet = hand?.bets[player.id] ?? 0;
          const win = won[player.id] ?? 0;
          const chips = bet || win;
          return (
            <div key={player.id}>
              <div className={PLACED} style={place(point, 1)}>
                <Seat player={player} table={table} />
              </div>
              {chips > 0 && (
                <div
                  className={`${PLACED} flex flex-col items-center gap-1 starting:opacity-0`}
                  style={place(point, 0.6)}
                >
                  <ChipStack chips={toFewestChips(chips)} className="h-auto w-28" minColumns={2} />
                  <span className="text-xl font-semibold">
                    {win > 0 && "+"}
                    {formatChips(chips)}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
