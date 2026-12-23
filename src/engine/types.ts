export type Street = "preflop" | "flop" | "turn" | "river" | "showdown" | "done";

export type Player = {
  id: string;
  name: string;
  stack: number;
  /** Total chips bought, shown next to the final count. */
  boughtIn: number;
  /** Already bought, unavailable until the final pot is paid. */
  pendingChips?: number;
  sittingOut: boolean;
  /** Left the table. Kept so their final chip count still shows. */
  left: boolean;
};

export type TableConfig = {
  name: string;
  smallBlind: number;
  bigBlind: number;
  buyIn: number;
};

export type Pot = { amount: number; eligible: string[]; winners: string[] };

export type Hand = {
  number: number;
  street: Street;
  /** Everyone dealt in, clockwise from the seat after the button. The button is last. */
  order: string[];
  button: string;
  /** Chips put in this street and over the whole hand. */
  bets: Record<string, number>;
  committed: Record<string, number>;
  folded: string[];
  /** Who was still in when this street began. */
  startedStreet: string[];
  /** Players who have acted on this street. Blinds do not count as acting. */
  acted: string[];
  currentBet: number;
  /** Size of the last full raise: the least anyone may raise by. */
  minRaise: number;
  /** Filled at showdown. */
  pots: Pot[];
};

export type Table = {
  config: TableConfig;
  hostId: string;
  players: Player[];
  button: string | null;
  handCount: number;
  hand: Hand | null;
  ended: boolean;
};

export type Action =
  | { type: "fold" }
  | { type: "check" }
  /** Match a bet so that this street's total becomes `to`: the bet the player saw and agreed to. */
  | { type: "call"; to: number }
  /** Bet or raise so that this street's total becomes `to`. */
  | { type: "raise"; to: number };

export type Command =
  | { type: "deal" }
  | { type: "act"; playerId: string; street: Street; action: Action }
  | { type: "award"; potIndex: number; winners: string[] }
  | { type: "buyIn"; playerId: string; amount: number }
  | { type: "sitOut"; playerId: string; value: boolean }
  | { type: "leave"; playerId: string }
  | { type: "move"; playerId: string; by: 1 | -1 }
  | { type: "blinds"; smallBlind: number; bigBlind: number }
  | { type: "end"; value: boolean };

/** Sitting down is its own command: only the server hands out player ids. */
export type SeatCommand = { type: "seat"; playerId: string; name: string };

export type LogEvent =
  | { kind: "joined" | "left" | "folded" | "checked"; playerId: string }
  | {
      kind:
        | "blind"
        | "called"
        | "bet"
        | "raised"
        | "allIn"
        | "won"
        | "queued"
        | "bought"
        | "returned";
      playerId: string;
      amount: number;
    }
  | { kind: "satOut" | "returnedToPlay"; playerId: string }
  | { kind: "moved"; playerId: string; by: 1 | -1 }
  | { kind: "awarded"; amount: number; winners: string[]; potIndex: number }
  | { kind: "dealt"; amount: number }
  | { kind: "street"; street: Street }
  | { kind: "blinds"; smallBlind: number; bigBlind: number }
  | { kind: "undone" | "tookBack"; playerId: string; original?: LogEvent; originalBy?: string }
  | { kind: "ended" | "reopened" };
