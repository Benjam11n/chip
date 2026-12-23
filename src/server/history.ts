import type { Move } from "~/engine/take-back.ts";
import type { LogEvent } from "~/engine/types.ts";
import type { LogEntry } from "~/shared/protocol.ts";

const MAX_EVENTS = 1000;

export function recordEvents(log: LogEntry[], events: LogEvent[], actor?: string) {
  const at = Date.now();
  for (const event of events) {
    // Automatic refunds, blinds and winnings aren't actions taken by the sender.
    const by =
      event.kind === "blind" ||
      event.kind === "won" ||
      event.kind === "returned" ||
      event.kind === "street"
        ? undefined
        : actor;
    log.unshift({ id: (log[0]?.id ?? 0) + 1, at, event, by });
  }
  if (log.length > MAX_EVENTS) log.length = MAX_EVENTS;
}

export function undoEvent(kind: "undone" | "tookBack", playerId: string, move: Move): LogEvent {
  return { kind, playerId, original: move.event, originalBy: move.by };
}
