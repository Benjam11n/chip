import { expect, type Page, test } from "@playwright/test";

import type { Command } from "../src/engine/types.ts";
import type { ClientMessage, ServerMessage } from "../src/shared/protocol.ts";
import {
  editPlayer,
  join,
  openTable,
  panel,
  phone,
  potShows,
  press,
  shows,
  takeSeat,
} from "./support.ts";

/** Hold the outgoing move until another phone confirms the competing move. */
async function holdCommand(page: Page, matches: (command: Command) => boolean) {
  const held = Promise.withResolvers<() => void>();
  await page.routeWebSocket(/\/ws\//, (socket) => {
    const server = socket.connectToServer();
    socket.onMessage((data) => {
      if (data !== "ping") {
        const message: ClientMessage = JSON.parse(String(data));
        if (message.type === "command" && matches(message.command)) {
          held.resolve(() => server.send(data));
          return;
        }
      }
      server.send(data);
    });
  });
  return held;
}

test("a call crossing a raise pays only the agreed amount until the player confirms the difference", async ({
  browser,
}) => {
  const { page: ana, code } = await openTable(browser);
  const ben = await phone(browser);
  const held = await holdCommand(
    ben,
    (command) =>
      command.type === "act" && command.action.type === "call" && command.action.to === 10,
  );
  await takeSeat(ben, code, "Ben");
  const cat = await join(browser, code, "Cat");
  await press(ana, "Deal hand 1");
  await press(ben, "Call 5");
  const release = await held.promise;
  await press(ana, "Raise");
  await ana.getByLabel("Bet amount").fill("100");
  await press(ana, "Raise to 100");
  // The third phone sees only confirmed changes. Ben's call is still in flight.
  await potShows(cat, 115);
  release();
  await potShows(cat, 120);
  await shows(ben, 990);
  await press(cat, "Call 90");
  await potShows(ben, 210);
  await press(ben, "Call 90");
  await expect(ana.getByText("Flop", { exact: true })).toBeVisible();
  await potShows(ana, 300);
  await shows(ben, 900);
});

test("losing the reply to a committed buy-in recovers exactly one purchase", async ({
  browser,
}) => {
  const { page: ana, code } = await openTable(browser);
  const ben = await phone(browser);
  let purchase: string | undefined;
  let dropped = false;
  const recovered = Promise.withResolvers<void>();
  await ben.routeWebSocket(/\/ws\//, (socket) => {
    const server = socket.connectToServer();
    const reconnecting = dropped;
    socket.onMessage((data) => {
      if (data !== "ping") {
        const message: ClientMessage = JSON.parse(String(data));
        if (message.type === "command" && message.command.type === "buyIn") purchase = message.id;
      }
      server.send(data);
    });
    server.onMessage((data) => {
      if (data !== "pong") {
        const message: ServerMessage = JSON.parse(String(data));
        if (message.type === "state" && !dropped && message.ack === purchase) {
          dropped = true;
          void socket.close();
          return;
        }
        if (message.type === "state" && reconnecting) recovered.resolve();
      }
      socket.send(data);
    });
  });
  await takeSeat(ben, code, "Ben");
  const row = await editPlayer(ben, "Ben");
  await row.getByRole("button", { name: "Buy 1,000 chips" }).click();
  await recovered.promise;
  await expect(row).toContainText("Buy-in 2,000");
  await ben.getByRole("button", { name: "Close" }).click();
  await expect(panel(ben).getByText("Reconnecting…")).toBeHidden();
  await press(ana, "Deal hand 1");
  await shows(ben, 1990);
  await ben.reload();
  await shows(ben, 1990);
  await potShows(ben, 15);
});

test("two phones awarding the same pot cannot pay it twice", async ({ browser }) => {
  const { page: ana, code } = await openTable(browser);
  const ben = await phone(browser);
  const held = await holdCommand(ben, (command) => command.type === "award");
  await takeSeat(ben, code, "Ben");
  await press(ana, "Deal hand 1");
  await press(ana, "Raise");
  await press(ana, /^All in$/);
  await press(ana, "All in 1,000");
  await press(ben, "Call 990");

  await press(ben, "You");
  await press(ben, "Award 2,000 to you");
  const release = await held.promise;
  await shows(ben, 2000);
  await press(ana, "You");
  await press(ana, "Award 2,000 to you");
  // Ben's optimistic win is replaced by Ana's confirmed payout.
  await shows(ben, 0);
  release();
  await expect(ben.getByText(/no pot to award/).first()).toBeVisible();
  await ben.reload();
  await shows(ben, 0);
  await shows(ana, 2000);
  await expect(panel(ben).getByRole("button", { name: "Buy 1,000 chips" })).toBeVisible();
});
