import { useState } from "react";

import { Button } from "~/components/ui/button.tsx";
import type { Pot } from "~/engine/types.ts";
import { useRoom } from "~/hooks/use-room.ts";
import { formatChips } from "~/lib/format.ts";

export function AwardPot({ pot, index, title }: { pot: Pot; index: number; title: string }) {
  const { send, nameOf, you } = useRoom();
  const [winners, setWinners] = useState<string[]>([]);
  const [first] = winners;
  const amount = formatChips(pot.amount);
  const label = !first
    ? "Select a winner"
    : winners.length === 1
      ? `Award ${amount} to ${first === you ? "you" : nameOf(first)}`
      : `Split ${amount} ${winners.length === 2 ? "two" : winners.length} ways`;
  const toggle = (id: string) =>
    setWinners((now) => (now.includes(id) ? now.filter((w) => w !== id) : [...now, id]));
  return (
    <div className="space-y-3" data-tall>
      <div>
        <h2 className="text-lg font-semibold">
          Who won the {title} of {formatChips(pot.amount)}?
        </h2>
        <p className="text-sm text-dim">Select more than one player to split it.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {pot.eligible.map((id) => (
          <Button
            aria-pressed={winners.includes(id)}
            className="aria-pressed:bg-fg aria-pressed:text-ground"
            key={id}
            onClick={() => toggle(id)}
          >
            {id === you ? "You" : nameOf(id)}
          </Button>
        ))}
      </div>
      <Button
        className="h-auto! min-h-14 w-full py-2 wrap-anywhere whitespace-normal!"
        disabled={winners.length === 0}
        onClick={() => send({ type: "award", potIndex: index, winners })}
        size="lg"
        variant="primary"
      >
        {label}
      </Button>
    </div>
  );
}
