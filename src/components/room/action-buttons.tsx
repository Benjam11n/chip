import { Button } from "~/components/ui/button.tsx";
import type { BettingOptions } from "~/engine/hand.ts";
import { formatChips } from "~/lib/format.ts";

/** The choices open to a player right now. */
export function ActionButtons({
  options,
  opening,
  onFold,
  onCheckOrCall,
  onRaise,
}: {
  options: BettingOptions;
  /** Nobody has bet yet, so raising is called betting. */
  opening: boolean;
  onFold?: () => void;
  onCheckOrCall?: () => void;
  onRaise?: () => void;
}) {
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-2">
      {/* Folding when checking is free is always a slip of the thumb. */}
      {!options.canCheck && (
        <Button aria-keyshortcuts="f" className="px-2!" onClick={onFold} size="lg">
          Fold
        </Button>
      )}
      <Button
        aria-keyshortcuts="c"
        className="px-2!"
        onClick={onCheckOrCall}
        size="lg"
        variant="primary"
      >
        {options.canCheck ? "Check" : `Call ${formatChips(options.call)}`}
      </Button>
      {options.raise && (
        <Button aria-keyshortcuts="r" className="px-2!" onClick={onRaise} size="lg">
          {opening ? "Bet" : "Raise"}
        </Button>
      )}
    </div>
  );
}
