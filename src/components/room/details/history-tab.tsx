import type { LogEvent } from "~/engine/types.ts";
import { useRoom } from "~/hooks/use-room.ts";
import { formatBlinds, formatChips } from "~/lib/format.ts";

function describe(event: LogEvent, nameOf: (id: string) => string): string {
  const who = "playerId" in event ? nameOf(event.playerId) : "";
  const amount = "amount" in event ? formatChips(event.amount) : "";
  switch (event.kind) {
    case "joined":
      return `${who} sat down`;
    case "left":
      return `${who} left`;
    case "folded":
      return `${who} folded`;
    case "checked":
      return `${who} checked`;
    case "blind":
      return `${who} posted ${amount}`;
    case "called":
      return `${who} called ${amount}`;
    case "bet":
      return `${who} bet ${amount}`;
    case "raised":
      return `${who} raised to ${amount}`;
    case "allIn":
      return `${who} went all in for ${amount}`;
    case "won":
      return `${who} won ${amount}`;
    case "bought":
      return `${who} bought ${amount}`;
    case "returned":
      return `${amount} came back to ${who}`;
    case "dealt":
      return `Hand ${amount}`;
    case "street":
      return `The ${event.street}`;
    case "blinds":
      return `Blinds are now ${formatBlinds(event)}`;
    case "undone":
      return `${who} undid the last move`;
    case "tookBack":
      return `${who} took back their move`;
    case "ended":
      return "The game ended";
    case "reopened":
      return "The game reopened";
  }
}

export function HistoryTab() {
  const { log, nameOf } = useRoom();
  return (
    <ol className="space-y-2 text-[15px]">
      {log.map(({ id, event }) => {
        const heading = event.kind === "dealt" || event.kind === "street";
        return (
          <li
            className={
              heading
                ? "border-t border-line pt-2 text-sm text-dim"
                : event.kind === "won"
                  ? "font-semibold"
                  : ""
            }
            key={id}
          >
            {describe(event, nameOf)}
          </li>
        );
      })}
    </ol>
  );
}
