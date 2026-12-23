import { Button } from "~/components/ui/button.tsx";
import { Field, inputClass } from "~/components/ui/field.tsx";
import { MAX_NAME_LENGTH, seated } from "~/engine/table.ts";
import { useRoom } from "~/hooks/use-room.ts";
import { textField } from "~/lib/form.ts";

import { PlayerRow } from "./player-row.tsx";

export function PlayersTab() {
  const { table, isHost, seatGuest } = useRoom();
  return (
    <div>
      <ul>
        {seated(table).map((p) => (
          <PlayerRow key={p.id} player={p} />
        ))}
      </ul>
      {isHost && !table.ended && (
        <form
          action={(form) => seatGuest(textField(form, "name"))}
          className="mt-4 flex items-end gap-2"
        >
          <div className="min-w-0 flex-1">
            <Field label="Add someone without a phone">
              <input
                autoComplete="off"
                className={inputClass}
                maxLength={MAX_NAME_LENGTH}
                name="name"
                placeholder="Name"
                required
              />
            </Field>
          </div>
          <Button className="h-12" type="submit">
            Add
          </Button>
        </form>
      )}
      {isHost && (
        <p className="mt-4 text-sm text-pretty text-dim">
          Seats run clockwise. Keep this list in the order people are sitting.
        </p>
      )}
    </div>
  );
}
