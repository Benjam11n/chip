import { useEffect, useState } from "react";

import type { BettingOptions } from "~/engine/hand.ts";
import type { Action, Table } from "~/engine/types.ts";
import { useHotkeys } from "~/hooks/use-hotkeys.ts";

import { ActionButtons } from "./action-buttons.tsx";
import { BetBuilder } from "./bet-builder.tsx";

/** Long enough to stop a double tap, too short to notice while the next card is dealt. */
const SETTLE_MS = 500;

/**
 * False for a moment after appearing. New choices land right under the thumb that made the last
 * one, or replace a call with a dearer one as someone raises.
 */
function useSettled() {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), SETTLE_MS);
    return () => clearTimeout(timer);
  }, []);
  return settled;
}

/** Fold, check or call, and bet or raise. */
export function ActionBar({
  table,
  playerId,
  options,
  onAct,
}: {
  table: Table;
  playerId: string;
  options: BettingOptions;
  onAct: (action: Action) => void;
}) {
  const [betting, setBetting] = useState(false);
  const settled = useSettled();
  const { canCheck, callTo, raise } = options;
  const checkOrCall = () => onAct(canCheck ? { type: "check" } : { type: "call", to: callTo });
  const openBet = raise ? () => setBetting(true) : undefined;
  useHotkeys(
    betting || !settled
      ? {}
      : { f: canCheck ? undefined : () => onAct({ type: "fold" }), c: checkOrCall, r: openBet },
  );

  if (betting && raise) {
    return (
      <BetBuilder
        onBet={(to) => onAct({ type: "raise", to })}
        onCancel={() => setBetting(false)}
        playerId={playerId}
        raise={raise}
        table={table}
      />
    );
  }
  return (
    <div className="transition-opacity inert:opacity-50" inert={!settled}>
      <ActionButtons
        onCheckOrCall={checkOrCall}
        onFold={() => onAct({ type: "fold" })}
        onRaise={openBet}
        options={options}
        opening={table.hand?.currentBet === 0}
      />
    </div>
  );
}
