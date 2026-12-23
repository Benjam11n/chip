import { Button } from "~/components/ui/button.tsx";
import { Field, inputClass } from "~/components/ui/field.tsx";
import { MAX_NAME_LENGTH } from "~/engine/table.ts";
import { useRoom } from "~/hooks/use-room.ts";
import { savedName, saveName } from "~/lib/device.ts";
import { textField } from "~/lib/form.ts";
import { formatChips } from "~/lib/format.ts";

export function JoinForm() {
  const { sit, table } = useRoom();
  return (
    <form
      className="space-y-4"
      // Not a form action: React would clear the name when it turns out to be taken.
      onSubmit={(event) => {
        event.preventDefault();
        const name = textField(new FormData(event.currentTarget), "name");
        saveName(name);
        sit(name);
      }}
    >
      <Field hint={`You’ll start with ${formatChips(table.config.buyIn)} chips.`} label="Your name">
        <input
          autoComplete="name"
          className={inputClass}
          defaultValue={savedName()}
          maxLength={MAX_NAME_LENGTH}
          name="name"
          placeholder="Shown to everyone at the table"
          required
        />
      </Field>
      <Button className="w-full" size="lg" type="submit" variant="primary">
        Take a seat
      </Button>
    </form>
  );
}
