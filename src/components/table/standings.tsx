import type { Table } from "~/engine/types.ts";
import { formatChips, formatNet } from "~/lib/format.ts";

/** What everyone finished with, most chips first, including anyone who left early. */
export const standings = (table: Table) => table.players.toSorted((a, b) => b.stack - a.stack);

export function Standings({ table, large = false }: { table: Table; large?: boolean }) {
  const small = large ? "text-base" : "text-sm";
  return (
    <ol className="divide-y divide-line">
      {standings(table).map((p) => (
        <li
          className={`flex items-center justify-between gap-4 ${large ? "py-2" : "py-3"}`}
          key={p.id}
        >
          <div className="min-w-0">
            <p className={`truncate font-semibold ${large ? "text-2xl" : "text-lg"}`}>{p.name}</p>
            <p className={`text-dim ${small}`}>Buy-in {formatChips(p.boughtIn)}</p>
          </div>
          <div className="text-right">
            <p className={`display ${large ? "text-3xl leading-none" : "text-2xl leading-tight"}`}>
              {formatChips(p.stack)}
            </p>
            <p className={`text-dim ${small}`}>{formatNet(p.stack - p.boughtIn)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
