import type { LogEvent } from "./types.ts";

const AUTOMATIC = new Set<LogEvent["kind"]>(["blind", "street", "returned", "won"]);

/** Things the table does by itself in answer to a move: nobody chose them. */
export const isAutomatic = (event: LogEvent) => AUTOMATIC.has(event.kind);
