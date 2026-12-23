import { Toast } from "@base-ui/react/toast";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";

import { TableDetails } from "~/components/room/details/table-details.tsx";
import { FinalChips } from "~/components/room/final-chips.tsx";
import { Invite } from "~/components/room/invite.tsx";
import { PlayerPanel } from "~/components/room/player-panel.tsx";
import { TableNotFound } from "~/components/room/table-not-found.tsx";
import { MyStack } from "~/components/table/my-stack.tsx";
import { Opponents } from "~/components/table/opponents.tsx";
import { Pot } from "~/components/table/pot.tsx";
import { Button } from "~/components/ui/button.tsx";
import { QrCode } from "~/components/ui/qr-code.tsx";
import { Sheet } from "~/components/ui/sheet.tsx";
import { Toasts } from "~/components/ui/toasts.tsx";
import { useTableUrl } from "~/hooks/use-browser-value.ts";
import { RoomContext, useRoomConnection } from "~/hooks/use-room.ts";
import { useWakeLock } from "~/hooks/use-wake-lock.ts";
import { formatBlinds } from "~/lib/format.ts";
import { getRoom } from "~/server/functions.ts";
import { normalizeCode } from "~/shared/code.ts";
import type { Snapshot } from "~/shared/protocol.ts";

export const Route = createFileRoute("/t/$code/")({
  beforeLoad: ({ params }) => {
    const code = normalizeCode(params.code);
    if (code !== params.code && code) throw redirect({ to: "/t/$code", params: { code } });
  },
  loader: ({ params }) => getRoom({ data: params.code }),
  // The live connection keeps the page current; never paint a cached table.
  gcTime: 0,
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.table.config.name ?? "Table not found"} | Chip` }],
  }),
  component: RoomPage,
});

function RoomPage() {
  const initial = Route.useLoaderData();
  const { code } = Route.useParams();
  if (!initial) return <TableNotFound />;
  return (
    <Toast.Provider limit={2} timeout={3500}>
      <Room code={code} initial={initial} key={code} />
      <Toasts />
    </Toast.Provider>
  );
}

function Room({ code, initial }: { code: string; initial: Snapshot }) {
  const { add } = Toast.useToastManager();
  const room = useRoomConnection(code, initial, (title) => add({ title }));
  const [sheet, setSheet] = useState<"invite" | "details" | null>(null);
  const url = useTableUrl(code);
  useWakeLock();

  const { table, gone, you } = room;
  const closeSheet = (open: boolean) => !open && setSheet(null);

  if (gone) return <TableNotFound />;
  if (table.ended) {
    return (
      <RoomContext value={room}>
        <div className="min-h-dvh bg-ground">
          <FinalChips />
        </div>
      </RoomContext>
    );
  }
  return (
    <RoomContext value={room}>
      <div className="group/room grid h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] bg-ground lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-x-8 lg:p-6">
        <main className="flex min-h-0 flex-col lg:row-span-2">
          <header className="flex items-center justify-between gap-3 px-5 pt-[max(0.75rem,env(safe-area-inset-top))] lg:px-0 lg:pt-0">
            <div className="min-w-0">
              <h1 className="truncate leading-tight font-semibold lg:text-xl">
                {table.config.name}
              </h1>
              <p className="text-sm text-dim">Blinds {formatBlinds(table.config)}</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setSheet("invite")} size="sm">
                Invite
              </Button>
              <Button className="lg:hidden" onClick={() => setSheet("details")} size="sm">
                Table
              </Button>
            </div>
          </header>
          <div className="px-2 pt-4 lg:pt-8">
            <Opponents table={table} viewer={you} />
          </div>
          <div className="@container-[size] grid min-h-0 flex-1 place-items-center overflow-clip py-2">
            {table.hand ? (
              <Pot table={table} />
            ) : (
              <div className="flex flex-col items-center gap-3">
                {url && <QrCode className="size-36 lg:size-56" url={url} />}
                <div className="text-center">
                  <p className="text-sm text-dim">Scan to join, or enter this code</p>
                  <p className="display text-3xl tracking-[0.12em] lg:text-4xl">{code}</p>
                </div>
              </div>
            )}
          </div>
          {you && (
            <div className="h-[clamp(3.5rem,17dvh,9rem)] shrink-0 px-5 group-has-data-tall/room:hidden lg:h-[24dvh] lg:border-b lg:border-line lg:group-has-data-tall/room:block">
              <MyStack playerId={you} table={table} />
            </div>
          )}
        </main>
        <aside className="hidden min-h-0 pb-6 lg:flex">
          <TableDetails />
        </aside>
        <PlayerPanel />
      </div>
      <Sheet onOpenChange={closeSheet} open={sheet === "invite"} title="Invite players">
        <Invite code={code} url={url} />
      </Sheet>
      <Sheet onOpenChange={closeSheet} open={sheet === "details"} title={table.config.name}>
        <TableDetails />
      </Sheet>
    </RoomContext>
  );
}
