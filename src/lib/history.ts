import { isAutomatic } from "~/engine/events.ts";
import type { LogEvent, Street } from "~/engine/types.ts";
import type { LogEntry } from "~/shared/protocol.ts";

type Mistake = { event: LogEvent; undoneBy: string };
export type HistoryLine = {
  id: number;
  event: LogEvent;
  by?: string;
  /** Set when it was undone and nothing has replaced it. `at` is the id of the undo. */
  undone?: { by: string; at: number };
  /** What was undone before this took its place, oldest first. */
  mistakes: Mistake[];
};

const ACTIONS = new Set<LogEvent["kind"]>([
  "folded",
  "checked",
  "called",
  "bet",
  "raised",
  "allIn",
]);

/** Two events with the same slot answer the same question, so the later can replace the earlier. */
function slotOf({ event, by }: HistoryLine): string | null {
  if (event.kind === "awarded") return `pot ${event.potIndex} ${by}`;
  return ACTIONS.has(event.kind) && "playerId" in event ? event.playerId : null;
}

/**
 * The log as people want to read it, newest first. An undone move and whatever replaced it share
 * one line, instead of three that have to be pieced together.
 */
export function readHistory(log: LogEntry[]): HistoryLine[] {
  return mergeCorrections(withoutUndos(log)).toReversed();
}

/** Oldest first, with each undo marked on the move it reversed instead of listed by itself. */
function withoutUndos(log: LogEntry[]): HistoryLine[] {
  const lines: HistoryLine[] = [];
  for (const { id, event, by } of log.toReversed()) {
    if ((event.kind === "undone" || event.kind === "tookBack") && event.original) {
      const original = JSON.stringify(event.original);
      const index = lines.findLastIndex(
        (line) => !line.undone && JSON.stringify(line.event) === original,
      );
      const line = lines[index];
      if (line) {
        line.undone = { by: event.playerId, at: id };
        // Undoing a move also undoes what the table did in answer to it.
        const next = lines.findIndex((l, i) => i > index && !isAutomatic(l.event));
        lines.splice(index + 1, (next === -1 ? lines.length : next) - index - 1);
        continue;
      }
    }
    lines.push({ id, event, by, mistakes: [] });
  }

  return lines;
}

/** Moves each undone line onto the one that replaced it in the same round. Oldest first. */
function mergeCorrections(lines: HistoryLine[]): HistoryLine[] {
  const replaced = new Set<HistoryLine>();
  let waiting = new Map<string, HistoryLine[]>();
  for (const line of lines) {
    const { kind } = line.event;
    const slot = slotOf(line);
    if (!line.undone && (kind === "dealt" || kind === "street")) waiting = new Map();
    if (!slot) continue;
    const earlier = waiting.get(slot) ?? [];
    if (line.undone) {
      waiting.set(slot, [...earlier, line]);
      continue;
    }
    for (const mistake of earlier) {
      if (!mistake.undone || mistake.undone.at > line.id) continue;
      line.mistakes.push({ event: mistake.event, undoneBy: mistake.undone.by });
      replaced.add(mistake);
    }
    waiting.delete(slot);
  }
  return lines.filter((line) => !replaced.has(line));
}

type HistorySection = {
  id: number;
  hand?: number;
  street?: Street;
  /** Newest first. */
  lines: HistoryLine[];
};

/** Splits history into rounds, newest first, so each round's title sits above its own moves. */
export function groupHistory(lines: HistoryLine[]): HistorySection[] {
  const sections: HistorySection[] = [{ id: 0, lines: [] }];
  for (const line of lines.toReversed()) {
    const { event, id, undone } = line;
    const current = sections[0];
    if (event.kind === "dealt" && !undone) {
      sections.unshift({ id, hand: event.amount, street: "preflop", lines: [] });
    } else if (event.kind === "street" && !undone) {
      sections.unshift({ id, hand: current?.hand, street: event.street, lines: [] });
    } else {
      current?.lines.unshift(line);
    }
  }
  return sections.filter((section) => section.hand || section.street || section.lines.length > 0);
}
