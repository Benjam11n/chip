import { Amount } from "~/components/ui/amount.tsx";
import { isInForStreet } from "~/engine/hand.ts";
import { winnings } from "~/engine/pots.ts";
import { handInProgress, seated } from "~/engine/table.ts";
import type { Player, Table } from "~/engine/types.ts";
import { toFewestChips } from "~/lib/chips.ts";
import { formatChips } from "~/lib/format.ts";

import { DealerMark, InMark } from "./marks.tsx";

/** Everyone but you, clockwise from your left. */
function clockwiseFrom(table: Table, viewer: string | null | undefined): Player[] {
  const players = seated(table);
  const index = players.findIndex((p) => p.id === viewer);
  return [...players.slice(index + 1), ...players.slice(0, Math.max(index, 0))];
}

/** Up to five share a row. More than that split into two rows as evenly as they can. */
const columnsFor = (count: number) => (count <= 5 ? count : Math.ceil(count / 2));

function Opponent({ player, table, large }: { player: Player; table: Table; large: boolean }) {
  const { hand } = table;
  const playing = handInProgress(table);
  const folded = playing && !!hand?.folded.includes(player.id);
  const allIn = playing && !folded && player.stack === 0;
  const isIn = isInForStreet(table, player.id);
  const out = playing ? folded : player.sittingOut || player.stack === 0;
  const bet = hand?.bets[player.id] ?? 0;
  const won = hand?.street === "done" ? (winnings(hand)[player.id] ?? 0) : 0;
  const chips = bet || won;
  const status = folded ? "Folded" : player.sittingOut ? "Sitting out" : null;

  return (
    <div
      className={`min-w-0 px-1 text-center transition-opacity duration-300 ${out ? "opacity-40" : ""}`}
    >
      <p
        className={`flex items-center justify-center gap-1 leading-tight ${large ? "text-base @2xl:text-2xl" : "text-[13px] @2xl:text-xl"}`}
      >
        <span className="truncate">{player.name}</span>
        {playing && isIn && <InMark />}
        {table.button === player.id && <DealerMark />}
        {status && <span className="sr-only">{status}</span>}
      </p>
      <p
        className={`display leading-tight ${large ? "text-[28px] @2xl:text-5xl" : "text-base @2xl:text-3xl"}`}
      >
        {allIn ? <span className="text-heart">All in</span> : <Amount value={player.stack} />}
      </p>
      <p
        className={`flex h-5 items-center justify-center gap-1 font-semibold @2xl:h-8 ${large ? "text-[15px] @2xl:text-xl" : "text-[13px] @2xl:text-lg"}`}
      >
        {chips > 0 && (
          <>
            <span
              aria-hidden
              className="size-2.5 rounded-full ring-2 ring-white/40 ring-inset @2xl:size-3.5"
              style={{ background: toFewestChips(chips)[0]?.chip.body }}
            />
            {won > 0 && "+"}
            {formatChips(chips)}
          </>
        )}
      </p>
    </div>
  );
}

/**
 * The people you are up against. Anyone who folded stays, dimmed, until the next street, so
 * nothing moves while you are about to tap. Then they make room for whoever is left.
 */
export function Opponents({ table, viewer }: { table: Table; viewer?: string | null }) {
  const { hand } = table;
  const everyone = clockwiseFrom(table, viewer);
  const playing = !!hand && handInProgress(table);
  const shown = playing ? everyone.filter((p) => hand.startedStreet.includes(p.id)) : everyone;
  const folded = playing
    ? everyone.filter((p) => hand.order.includes(p.id) && !shown.includes(p)).length
    : 0;
  const notDealt = everyone.length - shown.length - folded;
  const columns = columnsFor(shown.length);

  return (
    <div className="@container w-full">
      <ul className="flex flex-wrap justify-center gap-y-2 @2xl:gap-y-5">
        {shown.map((player) => (
          <li
            className="min-w-0"
            key={player.id}
            style={{ width: `${Math.min(44, 100 / columns)}%` }}
          >
            <Opponent large={shown.length <= 3} player={player} table={table} />
          </li>
        ))}
      </ul>
      {(folded > 0 || notDealt > 0) && (
        <p className="mt-1 text-center text-sm text-dim @2xl:text-lg">
          {[folded > 0 && `${folded} folded`, notDealt > 0 && `${notDealt} not in this hand`]
            .filter(Boolean)
            .join(", ")}
        </p>
      )}
    </div>
  );
}
