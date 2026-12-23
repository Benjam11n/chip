# Chip

Poker night without the chips. Bring a deck of cards; everyone's phone holds their stack.
Chip runs blinds, bets, side pots and split pots, and shows everyone's final chips at the end.

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm dev:lan    # also reachable from phones on the same Wi-Fi
```

| Command           | What it does                                              |
| ----------------- | --------------------------------------------------------- |
| `pnpm check`      | Oxfmt, Oxlint and type checking in one pass               |
| `pnpm fix`        | The same, applying fixes                                  |
| `pnpm test`       | Rules and permissions, including 2,000 random games       |
| `pnpm e2e`        | Several phones playing against the production build       |
| `pnpm run deploy` | Ship to Cloudflare (needs `pnpm exec cf auth login` once) |

## Buy-ins and history

Buy chips from the Players tab at any time during a game. If you're still in the hand,
the purchase counts toward your total buy-ins immediately and joins your playable stack
after the last pot is paid. Between hands or after folding, chips are available immediately.

History lists the latest 1,000 events, newest first. An undone move is struck out on the same line
as the move that replaced it. Anyone with the table link
can open **View history** from the final results without restarting play. Tables expire
seven days after the last saved action. If anyone is still connected at that check,
the server checks again a week later.

## Testing

Run `pnpm test` for the rules and server permissions. The pot tests compare the engine
with a chip-by-chip count across every combination of four players contributing one to four
chips with at least two players still in.

Install both engines once with `pnpm exec playwright install chromium webkit`.
Run `pnpm e2e` for both, or select one with `pnpm e2e --project=mobile-safari` or
`pnpm e2e --project=chromium`. The mobile Safari project uses Playwright WebKit with
an iPhone SE profile. It approximates Safari without running on a physical iPhone.

Playwright builds the app and starts a local Worker on port 4173. Each player has a separate
browser context. To repeat just the network races, run `pnpm e2e recovery --repeat-each=3`.
These tests hold or drop individual WebSocket messages while the Worker processes real moves.

## How it works

A **table** is the game itself: players, stacks and the current hand. A **room** is a table plus
everything around it: who is connected, the history and what can be undone.

1. A phone sends a **command** ("raise to 100") over a WebSocket. It also runs the command on its own
   copy of the table, so the move shows at once.
2. The room, one Durable Object per table, takes messages one at a time. It checks who may do what,
   applies the command, saves, and sends the new table to every phone.
3. Each phone replaces its guess with the server's answer.

Both sides use the same engine: `apply(table, command)` returns a new table and what happened, or
throws a `RuleError` written for the player to read.

There are no turns: people act in any order, and a street ends when everyone still in has matched the
bet. Two moves can therefore cross on the way to the server, so a call says how much it agreed to and
every action says which street it was meant for.

A seat belongs to a secret stored on the phone that took it. Tables are deleted after seven days
without play.

## Where things live

```
src/
  engine/        Poker rules as pure functions, with no dependencies
    apply.ts       The way in: runs one command
    hand.ts        Dealing, betting, awarding pots
    pots.ts        Side pots and splitting
    undo.ts        What can be undone, and taking back your own move
    events.ts      Which log events nobody chose
    table.ts       Who is seated, dealt in or still playing
    seats.ts       Sitting, leaving, moving, buying chips
  shared/        What phones and the server must agree on: messages and table codes
  server/        Runs on Cloudflare only
    table-room.ts  The Durable Object
    event-log.ts   Writing the history, newest first
    authorize.ts   Who may do what
    functions.ts   Create and load a table
  routes/        One file per page
  components/
    table/         The table itself: opponents, pot, chips, and the big-screen view
    room/          Everything on a player's screen at a live table
    home/          The landing page
    ui/            Buttons, fields, sheets: nothing that knows about poker
  hooks/         React hooks
  lib/           Browser-side code without React
    room-client.ts The live connection
    history.ts     Turning the log into the history people read
e2e/             Several phones playing against the production build
```

Imports point one way: `engine` imports nothing, `shared` only the engine, and `server` only those
two. Files import neighbours with `./` and everything else with `~/`.

## Stack

TanStack Start, React 19 with the Rust React Compiler, Tailwind 4, Base UI and NumberFlow,
on Cloudflare Workers. [Vite+](https://viteplus.dev) provides Vite, Vitest, Oxlint and Oxfmt.
