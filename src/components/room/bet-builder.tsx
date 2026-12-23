import { useState } from "react";

import { ChipFace } from "~/components/table/chips.tsx";
import { Button } from "~/components/ui/button.tsx";
import type { BettingOptions } from "~/engine/hand.ts";
import { potInPlay } from "~/engine/pots.ts";
import type { Table } from "~/engine/types.ts";
import { useHotkeys } from "~/hooks/use-hotkeys.ts";
import { betChips } from "~/lib/chips.ts";
import { formatChips } from "~/lib/format.ts";

/** Builds a bet from presets, chips or typing. */
export function BetBuilder({
  table,
  playerId,
  raise,
  onBet,
  onCancel,
}: {
  table: Table;
  playerId: string;
  raise: NonNullable<BettingOptions["raise"]>;
  onBet: (to: number) => void;
  onCancel: () => void;
}) {
  const [to, setTo] = useState(raise.min);
  const { currentBet = 0 } = table.hand ?? {};
  const clamp = (n: number) => Math.min(raise.max, Math.max(raise.min, Math.round(n)));
  // A pot-sized raise calls first, then raises by everything in the middle.
  const bet = table.hand?.bets[playerId] ?? 0;
  const pot = potInPlay(table) + (currentBet - bet);
  const presets = [
    ["Min", raise.min],
    ["½ pot", clamp(currentBet + pot / 2)],
    ["Pot", clamp(currentBet + pot)],
    ["All in", raise.max],
  ] as const;
  const legal = to >= raise.min && to <= raise.max;
  const verb = to === raise.max ? "All in" : currentBet === 0 ? "Bet" : "Raise to";
  useHotkeys({ escape: onCancel, enter: legal ? () => onBet(to) : undefined });

  return (
    <form
      className="space-y-3"
      data-betting
      data-tall
      onSubmit={(e) => {
        e.preventDefault();
        if (legal) onBet(to);
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <input
          aria-label="Bet amount"
          className="w-full min-w-0 bg-transparent text-5xl display focus:outline-none"
          inputMode="numeric"
          onChange={(e) => setTo(Number(e.target.value.replaceAll(/\D/g, "").slice(0, 9)))}
          onFocus={(e) => e.target.select()}
          value={formatChips(to)}
        />
        <Button
          disabled={to === raise.min}
          onClick={() => setTo(raise.min)}
          size="sm"
          variant="text"
        >
          Reset
        </Button>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {presets.map(([label, value]) => (
          <Button
            aria-pressed={to === value}
            className="px-1! aria-pressed:bg-fg aria-pressed:text-ground"
            key={label}
            onClick={() => setTo(value)}
            size="sm"
          >
            {label}
          </Button>
        ))}
      </div>
      <div className="flex justify-between gap-2 px-1">
        {betChips(table.config.smallBlind, raise.max).map((chip) => (
          <button
            aria-label={`Add ${chip.value}`}
            className="rounded-full transition duration-150 ease-out active:translate-y-0.5 active:scale-95 disabled:opacity-35"
            disabled={to >= raise.max}
            key={chip.value}
            onClick={() => setTo((n) => clamp(n + chip.value))}
            type="button"
          >
            <ChipFace chip={chip} className="size-16 drop-shadow-md" />
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[1fr_2fr] gap-2">
        <Button onClick={onCancel} size="lg">
          Back
        </Button>
        <Button disabled={!legal} size="lg" type="submit" variant="primary">
          {legal ? `${verb} ${formatChips(to)}` : `Minimum ${formatChips(raise.min)}`}
        </Button>
      </div>
    </form>
  );
}
