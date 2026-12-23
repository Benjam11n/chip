import { Amount } from "~/components/ui/amount.tsx";
import { potInPlay, winnings } from "~/engine/pots.ts";
import type { Table } from "~/engine/types.ts";
import { formatList } from "~/lib/format.ts";

const BOARD_CARDS = { preflop: 0, flop: 3, turn: 4, river: 5, showdown: 5, done: 0 };
const STREET_LABEL = {
  preflop: "Before the flop",
  flop: "Flop",
  turn: "Turn",
  river: "River",
  showdown: "Showdown",
  done: "",
};

/** Which community cards should be out by now. */
function Board({ dealt }: { dealt: number }) {
  return (
    <div aria-hidden className="flex gap-1 @2xl:gap-2 [@container_(height<8.5rem)]:hidden">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          className={`h-6 w-[17px] rounded-[3px] transition-colors duration-500 @2xl:h-12 @2xl:w-[34px] @2xl:rounded-md ${
            i < dealt ? "bg-fg" : "bg-control"
          }`}
          key={i}
          style={{ transitionDelay: `${(i % 3) * 70}ms` }}
        />
      ))}
    </div>
  );
}

/** The middle of the table: street, pot and board, or who won. The pot is the last to go when space is short. */
export function Pot({ table }: { table: Table }) {
  const { hand } = table;
  if (!hand) return null;
  if (hand.street === "done") {
    const names = Object.keys(winnings(hand)).map(
      (id) => table.players.find((p) => p.id === id)?.name ?? "Someone",
    );
    return (
      <p className="display max-w-xs text-center text-3xl leading-tight text-balance @2xl:max-w-2xl @2xl:text-6xl">
        {names.length > 1 ? `${formatList(names)} split it` : `${names[0]} takes it`}
      </p>
    );
  }
  return (
    <div className="flex flex-col items-center gap-2.5 @2xl:gap-5">
      <p className="font-medium text-dim @2xl:text-2xl [@container_(height<5.5rem)]:hidden">
        {STREET_LABEL[hand.street]}
      </p>
      <p className="display text-6xl leading-none @2xl:text-8xl" data-testid="pot">
        <span className="sr-only">Pot </span>
        <Amount value={potInPlay(table)} />
      </p>
      <Board dealt={BOARD_CARDS[hand.street]} />
    </div>
  );
}
