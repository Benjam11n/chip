import { Button } from "~/components/ui/button.tsx";
import { Field, inputClass } from "~/components/ui/field.tsx";
import { handInProgress, MAX_STAKE } from "~/engine/table.ts";
import { useRoom } from "~/hooks/use-room.ts";
import { formatBlinds, formatChips } from "~/lib/format.ts";

export function SettingsTab() {
  const { table, isHost, send } = useRoom();
  const playing = handInProgress(table);
  const { smallBlind, bigBlind, buyIn } = table.config;
  if (!isHost) {
    return (
      <p className="text-dim">
        Blinds are {formatBlinds(table.config)} and the buy-in is {formatChips(buyIn)}. Only the
        host can change blinds or end the game.
      </p>
    );
  }
  return (
    <div className="space-y-6">
      <form
        className="space-y-3"
        key={`${smallBlind}-${bigBlind}`}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          send({
            type: "blinds",
            smallBlind: Number(form.get("small")),
            bigBlind: Number(form.get("big")),
          });
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Small blind">
            <input
              className={inputClass}
              defaultValue={smallBlind}
              inputMode="numeric"
              max={MAX_STAKE}
              min={1}
              name="small"
              required
              type="number"
            />
          </Field>
          <Field label="Big blind">
            <input
              className={inputClass}
              defaultValue={bigBlind}
              inputMode="numeric"
              max={MAX_STAKE}
              min={1}
              name="big"
              required
              type="number"
            />
          </Field>
        </div>
        <Button className="w-full" disabled={playing} type="submit">
          Change blinds
        </Button>
      </form>
      <Button
        className="w-full"
        disabled={playing}
        onClick={() => send({ type: "end", value: true })}
        variant="danger"
      >
        End game
      </Button>
      {playing && (
        <p className="text-sm text-dim">You can change blinds or end the game after this hand.</p>
      )}
    </div>
  );
}
