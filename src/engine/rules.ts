/** Thrown for illegal moves. The message is written for the player who made it. */
export class RuleError extends Error {}

export function rule(ok: unknown, message: string): asserts ok {
  if (!ok) throw new RuleError(message);
}

export const isChips = (n: number) => Number.isSafeInteger(n) && n > 0;
