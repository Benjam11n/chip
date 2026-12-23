import { Button } from "~/components/ui/button.tsx";
import { canBeDealt } from "~/engine/table.ts";
import { useRoom } from "~/hooks/use-room.ts";
import { formatChips } from "~/lib/format.ts";

/** Deal the next hand, or do what is needed to be in it. */
export function BetweenHands() {
  const { table, send, you } = useRoom();
  const me = table.players.find((p) => p.id === you);
  if (!me) return null;
  const ready = canBeDealt(table).length >= 2;
  const { buyIn } = table.config;
  if (me.stack === 0) {
    return (
      <div className="space-y-2">
        <Button
          className="w-full"
          onClick={() => send({ type: "buyIn", playerId: me.id, amount: buyIn })}
          size="lg"
          variant="primary"
        >
          Buy {formatChips(buyIn)} chips
        </Button>
        {ready && (
          <Button className="w-full" onClick={() => send({ type: "deal" })}>
            Deal without me
          </Button>
        )}
      </div>
    );
  }
  if (me.sittingOut) {
    return (
      <Button
        className="w-full"
        onClick={() => send({ type: "sitOut", playerId: me.id, value: false })}
        size="lg"
        variant="primary"
      >
        Deal me back in
      </Button>
    );
  }
  return (
    <Button
      className="w-full"
      disabled={!ready}
      onClick={() => send({ type: "deal" })}
      size="lg"
      variant="primary"
    >
      {ready ? `Deal hand ${table.handCount + 1}` : "Waiting for another player"}
    </Button>
  );
}
