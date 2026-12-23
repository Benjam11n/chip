import { createContext, use, useEffect, useState, useSyncExternalStore } from "react";

import type { Command } from "~/engine/types.ts";
import { RoomClient, type RoomState } from "~/lib/room-client.ts";
import type { Snapshot } from "~/shared/protocol.ts";

export type Room = RoomState & {
  code: string;
  isHost: boolean;
  send: (command: Command) => void;
  sit: (name: string) => void;
  seatGuest: (name: string) => void;
  undo: () => void;
  takeBack: () => void;
  nameOf: (id: string) => string;
};

/** Opens the live connection to a table for as long as the page is showing. */
export function useRoomConnection(
  code: string,
  initial: Snapshot,
  onError: (message: string) => void,
): Room {
  const [client] = useState(() => new RoomClient(code, initial));
  const state = useSyncExternalStore(client.subscribe, client.getState, client.getState);
  useEffect(() => {
    client.onError(onError);
  }, [client, onError]);
  useEffect(() => client.start(), [client]);

  return {
    ...state,
    code,
    isHost: !!state.you && state.table.hostId === state.you,
    send: client.send,
    sit: client.sit,
    seatGuest: client.seatGuest,
    undo: client.undo,
    takeBack: client.takeBack,
    nameOf: (id) => state.table.players.find((p) => p.id === id)?.name ?? "Someone",
  };
}

export const RoomContext = createContext<Room | null>(null);

/** The room this component is inside. */
export function useRoom(): Room {
  const room = use(RoomContext);
  if (!room) throw new Error("useRoom needs a RoomContext");
  return room;
}
