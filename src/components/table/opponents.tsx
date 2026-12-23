import { Popover } from "@base-ui/react/popover";

import { Amount } from "~/components/ui/amount.tsx";
import { roundStatus } from "~/engine/hand.ts";
import { winnings } from "~/engine/pots.ts";
import { handInProgress, seated } from "~/engine/table.ts";
import type { Hand, Player, Table } from "~/engine/types.ts";
import { formatChips } from "~/lib/format.ts";

import { BetMarker } from "./bet-marker.tsx";
import { DealerMark } from "./marks.tsx";

/** Everyone but you, clockwise from your left. */
function clockwiseFrom(table: Table, viewer: string | null | undefined): Player[] {
  const players = seated(table);
  const index = players.findIndex((p) => p.id === viewer);
  return [...players.slice(index + 1), ...players.slice(0, Math.max(index, 0))];
}

/** Up to five share a row. More than that split into two rows as evenly as they can. */
const columnsFor = (count: number) => (count <= 5 ? count : Math.ceil(count / 2));

const SPOKEN_STATUS = { waiting: "still to act", in: "in", folded: "folded" };

/** The numbers you only need now and then. */
function OpponentNumbers({ player, hand }: { player: Player; hand: Hand }) {
  return (
    <Popover.Portal>
      <Popover.Positioner className="z-30" collisionPadding={12} sideOffset={6}>
        <Popover.Popup className="min-w-40 rounded-2xl bg-control px-4 py-3 text-sm shadow-xl ring-1 shadow-black/40 ring-line transition duration-150 ease-out focus-visible:outline-none data-ending-style:opacity-0 data-starting-style:-translate-y-1 data-starting-style:opacity-0">
          <Popover.Title className="font-semibold">{player.name}</Popover.Title>
          <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-5 gap-y-0.5">
            <dt className="text-dim">Chips left</dt>
            <dd className="text-right font-semibold">{formatChips(player.stack)}</dd>
            <dt className="text-dim">In this hand</dt>
            <dd className="text-right font-semibold">
              {formatChips(hand.committed[player.id] ?? 0)}
            </dd>
          </dl>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  );
}

/** Someone in the hand. Tapping them shows their numbers. */
function OpponentInHand({
  player,
  table,
  hand,
  large,
}: {
  player: Player;
  table: Table;
  hand: Hand;
  large: boolean;
}) {
  const status = roundStatus(table, hand, player.id);
  const allIn = status !== "folded" && player.stack === 0;
  const bet = hand.bets[player.id] ?? 0;
  const isDealer = table.button === player.id;
  const spoken = [
    isDealer && "dealer",
    allIn ? "all in" : SPOKEN_STATUS[status],
    bet > 0 && `bet ${formatChips(bet)}`,
  ].filter(Boolean);

  return (
    <Popover.Root>
      <Popover.Trigger
        className={`w-full min-w-0 rounded-xl px-0.5 text-center transition-opacity duration-300 ${status === "folded" ? "opacity-60" : ""}`}
      >
        <span
          className={`relative mx-auto block ${large ? "size-16 @2xl:size-24" : "size-[3.125rem] short:size-11 @2xl:size-16"}`}
        >
          <BetMarker bet={bet} status={status} />
          {isDealer && (
            <span
              aria-hidden
              className="absolute -top-0.5 -right-1.5 rounded-full text-[13px] ring-2 ring-ground @2xl:text-lg"
            >
              <DealerMark />
            </span>
          )}
          {allIn && (
            <span
              aria-hidden
              className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-heart px-1.5 text-[11px] leading-4 font-bold whitespace-nowrap text-ground ring-2 ring-ground @2xl:px-2.5 @2xl:text-base"
            >
              All in
            </span>
          )}
        </span>
        <span
          className={`mt-1.5 block truncate @2xl:mt-2.5 leading-tight ${status === "waiting" ? "font-semibold" : ""} ${large ? "text-base @2xl:text-2xl" : "text-[13px] @2xl:text-xl"}`}
        >
          {player.name}
        </span>
        <span className="sr-only">, {spoken.join(", ")}</span>
      </Popover.Trigger>
      <OpponentNumbers hand={hand} player={player} />
    </Popover.Root>
  );
}

/** Someone between hands, when what they have left is the thing to know. */
function OpponentBetweenHands({
  player,
  table,
  large,
}: {
  player: Player;
  table: Table;
  large: boolean;
}) {
  const { hand } = table;
  const won = hand ? (winnings(hand)[player.id] ?? 0) : 0;
  const out = player.sittingOut || player.stack === 0;
  return (
    <div
      className={`min-w-0 px-1 text-center transition-opacity duration-300 ${out ? "opacity-40" : ""}`}
    >
      <p
        className={`flex items-center justify-center gap-1 leading-tight ${large ? "text-base @2xl:text-2xl" : "text-[13px] @2xl:text-xl"}`}
      >
        <span className="truncate">{player.name}</span>
        {table.button === player.id && <DealerMark />}
        {player.sittingOut && <span className="sr-only">Sitting out</span>}
      </p>
      <p
        className={`leading-tight text-dim ${large ? "text-sm @2xl:text-lg" : "text-xs @2xl:text-base"}`}
      >
        <Amount value={player.stack} />
      </p>
      {won > 0 && (
        <p
          className={`leading-snug font-semibold ${large ? "text-xl @2xl:text-3xl" : "text-base @2xl:text-xl"}`}
        >
          <span className="sr-only">Won </span>+{formatChips(won)}
        </p>
      )}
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
            {playing ? (
              <OpponentInHand hand={hand} large={shown.length <= 3} player={player} table={table} />
            ) : (
              <OpponentBetweenHands large={shown.length <= 3} player={player} table={table} />
            )}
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
