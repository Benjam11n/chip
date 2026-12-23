import { Fragment } from "react";

import type { LogEvent } from "~/engine/types.ts";
import { useRoom } from "~/hooks/use-room.ts";
import { formatBlinds, formatChips, formatList, STREET_LABEL } from "~/lib/format.ts";
import { groupHistory, type HistoryLine, readHistory } from "~/lib/history.ts";

/** Who did something, and what. The two are separate so that a mistake can be struck out alone. */
function describe(
  event: LogEvent,
  nameOf: (id: string) => string,
  by?: string,
): { who?: string; what: string } {
  const who = "playerId" in event ? nameOf(event.playerId) : undefined;
  const amount = "amount" in event ? formatChips(event.amount) : "";
  switch (event.kind) {
    case "awarded":
      return {
        who: by ? nameOf(by) : "Someone",
        what: `awarded ${amount} to ${formatList(event.winners.map(nameOf))}`,
      };
    case "queued":
      return { who, what: `bought ${amount} for next hand` };
    case "satOut":
      return { who, what: "sat out" };
    case "returnedToPlay":
      return { who, what: "is back in" };
    case "moved":
      return { who, what: `moved one seat ${event.by === 1 ? "down" : "up"}` };
    case "joined":
      return { who, what: "sat down" };
    case "left":
      return { who, what: "left" };
    case "folded":
      return { who, what: "folded" };
    case "checked":
      return { who, what: "checked" };
    case "blind":
      return { who, what: `posted ${amount}` };
    case "called":
      return { who, what: `called ${amount}` };
    case "bet":
      return { who, what: `bet ${amount}` };
    case "raised":
      return { who, what: `raised to ${amount}` };
    case "allIn":
      return { who, what: `went all in for ${amount}` };
    case "won":
      return { who, what: `won ${amount}` };
    case "bought":
      return { who, what: `bought ${amount}` };
    case "returned":
      return { what: `${amount} came back to ${who}` };
    case "dealt":
      return { who: by && nameOf(by), what: `dealt hand ${amount}` };
    case "street":
      return { what: `The ${event.street}` };
    case "blinds":
      return { what: `Blinds are now ${formatBlinds(event)}` };
    case "undone":
      return { who, what: "undid the last move" };
    case "tookBack":
      return { who, what: "took back their move" };
    case "ended":
      return { what: "The game ended" };
    case "reopened":
      return { what: "The game reopened" };
  }
}

function Undone({ children }: { children: string }) {
  return <del className="text-dim decoration-1">{children}</del>;
}

function Line({ line: { event, by, undone, mistakes } }: { line: HistoryLine }) {
  const { nameOf } = useRoom();
  const { who, what } = describe(event, nameOf, by);
  const player = "playerId" in event ? event.playerId : by;
  const fixer = mistakes.findLast((m) => m.undoneBy !== player)?.undoneBy;
  return (
    <li className={event.kind === "won" ? "font-semibold" : ""}>
      {who && `${who} `}
      {mistakes.map((mistake, i) => (
        // oxlint-disable-next-line react/no-array-index-key -- mistakes never reorder
        <Fragment key={i}>
          <Undone>{describe(mistake.event, nameOf).what}</Undone>{" "}
        </Fragment>
      ))}
      {undone ? <Undone>{what}</Undone> : what}
      {(undone || fixer) && (
        <span className="text-sm text-dim">
          {" "}
          {fixer && `(fixed by ${nameOf(fixer)})`}
          {undone && (undone.by === player ? "(undone)" : `(undone by ${nameOf(undone.by)})`)}
        </span>
      )}
    </li>
  );
}

export function HistoryTab() {
  const { log } = useRoom();
  return (
    <div className="space-y-4 text-[15px]">
      {groupHistory(readHistory(log)).map(({ id, hand, street, lines }) => (
        <section className="border-t border-line pt-3 first:border-0 first:pt-0" key={id}>
          {street && (
            <h3 className="mb-2 text-sm text-dim">
              {[hand && `Hand ${hand}`, STREET_LABEL[street]].filter(Boolean).join(" · ")}
            </h3>
          )}
          <ol className="space-y-2">
            {lines.map((line) => (
              <Line key={line.id} line={line} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
