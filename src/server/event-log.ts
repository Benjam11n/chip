import { isAutomatic } from "~/engine/events.ts";
import type { LogEvent } from "~/engine/types.ts";
import type { LogEntry } from "~/shared/protocol.ts";

const MAX_EVENTS = 1000;

/** Adds what one command did to the log, newest first, and drops the oldest events past the limit. */
export function recordEvents(log: LogEntry[], events: LogEvent[], actor: string) {
  const at = Date.now();
  for (const event of events) {
    const by = isAutomatic(event) ? undefined : actor;
    log.unshift({ id: (log[0]?.id ?? 0) + 1, at, event, by });
  }
  if (log.length > MAX_EVENTS) log.length = MAX_EVENTS;
}
