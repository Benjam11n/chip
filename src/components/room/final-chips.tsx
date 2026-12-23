import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { Standings } from "~/components/table/standings.tsx";
import { Button, buttonClass } from "~/components/ui/button.tsx";
import { Sheet } from "~/components/ui/sheet.tsx";
import { standings } from "~/engine/table.ts";
import { useRoom } from "~/hooks/use-room.ts";
import { useShare } from "~/hooks/use-share.ts";
import { formatChips, formatNet } from "~/lib/format.ts";

import { HistoryTab } from "./details/history-tab.tsx";

/** The end of the night: what everyone finished with, including anyone who left early. */
export function FinalChips() {
  const { table, isHost, send } = useRoom();
  const [historyOpen, setHistoryOpen] = useState(false);
  const share = useShare();
  const hands = `${table.handCount} ${table.handCount === 1 ? "hand" : "hands"}`;

  const summary = () =>
    [
      `${table.config.name}: ${hands} played`,
      ...standings(table).map(
        (p) => `${p.name}: ${formatChips(p.stack)} (${formatNet(p.stack - p.boughtIn)})`,
      ),
    ].join("\n");

  return (
    <main className="mx-auto w-full max-w-lg space-y-8 px-5 py-8">
      <header>
        <h1 className="text-4xl leading-none display">Final chips</h1>
        <p className="mt-3 text-dim">
          {table.config.name} · {hands} played
        </p>
      </header>

      <Standings table={table} />

      <div className="grid gap-2">
        <Button onClick={() => share({ text: summary() })} size="lg" variant="primary">
          Share results
        </Button>
        <Button onClick={() => setHistoryOpen(true)}>View history</Button>
        <Sheet open={historyOpen} onOpenChange={setHistoryOpen} title="Game history">
          <HistoryTab />
        </Sheet>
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
