import { createFileRoute, Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { type SubmitEvent, useState, useTransition } from "react";

import { Button, buttonClass } from "~/components/ui/button.tsx";
import { Field, inputClass } from "~/components/ui/field.tsx";
import {
  MAX_NAME_LENGTH,
  MAX_STAKE,
  MAX_TABLE_NAME_LENGTH,
  stakesProblem,
} from "~/engine/table.ts";
import { useBrowserValue } from "~/hooks/use-browser-value.ts";
import { deviceToken, savedName, saveName } from "~/lib/device.ts";
import { textField } from "~/lib/form.ts";
import { formatBlinds, formatChips } from "~/lib/format.ts";
import { createRoom } from "~/server/functions.ts";

export const Route = createFileRoute("/new")({
  head: () => ({ meta: [{ title: "Start a table | Chip" }] }),
  component: NewTablePage,
});

type Stakes = { smallBlind: number; bigBlind: number; buyIn: number };

const DEFAULT_STAKES: Stakes = { smallBlind: 5, bigBlind: 10, buyIn: 1000 };
const STAKE_PRESETS: Stakes[] = [
  { smallBlind: 1, bigBlind: 2, buyIn: 200 },
  DEFAULT_STAKES,
  { smallBlind: 25, bigBlind: 50, buyIn: 5000 },
];

function NewTablePage() {
  const navigate = useNavigate();
  // Until then the browser would send the form itself, and start nothing.
  const hydrated = useHydrated();
  const [stakes, setStakes] = useState(DEFAULT_STAKES);
  const rememberedName = useBrowserValue(savedName);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Not a form action: React would clear what was typed when creating fails.
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const hostName = textField(form, "hostName");
    const problem = hostName ? stakesProblem(stakes) : "Enter your name.";
    setError(problem);
    if (problem) return;
    saveName(hostName);
    startTransition(async () => {
      try {
        const code = await createRoom({
          data: {
            token: deviceToken(),
            hostName,
            name: textField(form, "name") || "Poker night",
            ...stakes,
          },
        });
        await navigate({ to: "/t/$code", params: { code } });
      } catch {
        setError("The table couldn’t be created. Check your connection and try again.");
      }
    });
  };

  const stakeField = (key: keyof Stakes, label: string) => (
    <Field label={label}>
      <input
        className={inputClass}
        inputMode="numeric"
        max={MAX_STAKE}
        min={1}
        name={key}
        onChange={(e) => setStakes({ ...stakes, [key]: Math.floor(Number(e.target.value)) })}
        required
        type="number"
        value={stakes[key] || ""}
      />
    </Field>
  );

  return (
    <main className="min-h-dvh px-5 py-6 bg-ground">
      <div className="mx-auto max-w-md">
        <Link className={`${buttonClass("text", "sm")} -ml-4`} to="/">
          Back
        </Link>
        <h1 className="mt-4 mb-8 text-4xl display">Start a table</h1>
        <form onSubmit={submit} className="space-y-6">
          <Field label="Your name">
            <input
              autoComplete="name"
              className={inputClass}
              maxLength={MAX_NAME_LENGTH}
              name="hostName"
              placeholder="Shown to everyone at the table"
              required
              defaultValue={rememberedName}
            />
          </Field>
          <Field label="Table name">
            <input
              autoComplete="off"
              className={inputClass}
              defaultValue="Poker night"
              maxLength={MAX_TABLE_NAME_LENGTH}
              name="name"
            />
          </Field>
          <fieldset disabled={!hydrated}>
            <legend className="mb-2 text-sm font-medium">Stakes</legend>
            <div className="grid grid-cols-3 gap-2">
              {STAKE_PRESETS.map((s) => (
                <Button
                  aria-pressed={
                    s.smallBlind === stakes.smallBlind &&
                    s.bigBlind === stakes.bigBlind &&
                    s.buyIn === stakes.buyIn
                  }
                  className="h-16! flex-col gap-0! rounded-2xl! px-2! aria-pressed:bg-fg aria-pressed:text-ground"
                  key={s.bigBlind}
                  onClick={() => setStakes(s)}
                >
                  <span className="text-lg display">{formatBlinds(s)}</span>
                  <span className="text-xs font-normal">{formatChips(s.buyIn)} buy-in</span>
                </Button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {stakeField("smallBlind", "Small blind")}
              {stakeField("bigBlind", "Big blind")}
              {stakeField("buyIn", "Buy-in")}
            </div>
          </fieldset>
          {error && (
            <p className="font-medium text-heart" role="alert">
              {error}
            </p>
          )}
          <Button
            className="w-full"
            disabled={!hydrated || pending}
            size="lg"
            type="submit"
            variant="primary"
          >
            {pending ? "Starting the table…" : "Start table"}
          </Button>
        </form>
      </div>
    </main>
  );
}
