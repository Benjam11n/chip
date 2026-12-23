import { Link } from "@tanstack/react-router";

import { Button, buttonClass } from "~/components/ui/button.tsx";
import { useRoom } from "~/hooks/use-room.ts";
import { useShare } from "~/hooks/use-share.ts";
import { formatChips } from "~/lib/format.ts";

/** The end of the night: what everyone finished with, including anyone who left early. */
export function FinalChips() {
  const { table, isHost, send } = useRoom();
  const share = useShare();
  const players = table.players.toSorted((a, b) => b.stack - a.stack);
  const hands = `${table.handCount} ${table.handCount === 1 ? "hand" : "hands"}`;

  const summary = () =>
    [
      `${table.config.name}, ${hands}`,
      ...players.map(
        (p) => `${p.name} ${formatChips(p.stack)} (in for ${formatChips(p.boughtIn)})`,
      ),
    ].join("\n");

  return (
    <main className="mx-auto w-full max-w-lg space-y-8 px-5 py-8">
      <header>
        <h1 className="text-4xl leading-none display">Final chips</h1>
        <p className="mt-3 text-dim">{hands} played.</p>
      </header>

      <ol className="divide-y divide-line">
        {players.map((p) => (
          <li className="flex items-center justify-between gap-4 py-3" key={p.id}>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{p.name}</p>
              <p className="text-sm text-dim">In for {formatChips(p.boughtIn)}</p>
            </div>
            <span className="text-2xl display">{formatChips(p.stack)}</span>
          </li>
        ))}
      </ol>

      <div className="grid gap-2">
        <Button onClick={() => share({ text: summary() })} size="lg" variant="primary">
          Share results
        </Button>
        {isHost && (
          <Button onClick={() => send({ type: "end", value: false })}>Keep playing</Button>
        )}
        <Link className={buttonClass("text")} to="/new">
          Start a new table
        </Link>
      </div>
    </main>
  );
}
