import { expect, test } from "@playwright/test";

import { join, openTable, panel, phone, press, shows } from "./support.ts";

test("three phones play a hand in any order, take back a slip and end the game", async ({
  browser,
}) => {
  const { page: ana, code } = await openTable(browser);
  const ben = await join(browser, code, "Ben");
  const cat = await join(browser, code, "Cat");

  await press(ana, "Deal hand 1");
  // Anyone may go first. Ana meant to raise, and Cat has already checked since.
  await press(ana, "Call 10");
  await press(cat, "Check");
  await press(ana, "Undo my move");
  await press(ana, "Raise");
  await ana.getByLabel("Bet amount").fill("100");
  await press(ana, "Raise to 100");
  // The raise asks Cat again.
  await press(cat, "Call 90");
  await expect(panel(cat).getByText("Waiting for Ben")).toBeVisible();
  await expect(cat.getByRole("button", { name: /^Ana.*in, bet 100$/ })).toBeVisible();
  await cat.getByRole("button", { name: /^Ben.*still to act, bet 5$/ }).click();
  await expect(cat.getByRole("dialog", { name: "Ben" })).toContainText("Chips left995");
  await cat.keyboard.press("Escape");
  await press(ben, "Call 95");

  for (const _ of ["flop", "turn", "river"]) {
    await press(cat, "Check");
    await press(ana, "Check");
    await press(ben, "Check");
  }
  await press(cat, "Ben");
  await press(cat, "Award 300 to Ben");
  await shows(ben, 1200);
  await shows(ana, 900);

  await ana.getByRole("button", { name: "Table", exact: true }).click();
  await ana.getByRole("tab", { name: "Settings" }).click();
  await ana.getByRole("button", { name: "End game" }).click();
  await expect(cat.getByRole("heading", { name: "Final chips" })).toBeVisible();
  await expect(cat.getByRole("listitem")).toHaveText([/Ben.*1,200/, /Ana.*900/, /Cat.*900/]);
});

test("a seat survives a reload, and other phones can't use it", async ({ browser }) => {
  const { page: ana, code } = await openTable(browser);
  await ana.reload();
  await shows(ana, 1000);

  const stranger = await phone(browser);
  await stranger.goto(`/t/${code}`);
  await stranger.getByLabel("Your name").fill("Ana");
  await stranger.getByRole("button", { name: "Take a seat" }).click();
  await expect(stranger.getByText("Someone at the table already has that name.")).toBeVisible();
});

test("the server refuses commands from people who may not give them", async ({ browser }) => {
  const { page: ana, code } = await openTable(browser);
  const ben = await join(browser, code, "Ben");
  await press(ana, "Deal hand 1");

  /** Speaks to the table directly, skipping the interface. */
  const replies = await ben.evaluate(
    async ([table]) => {
      const socket = new WebSocket(`${location.origin.replace(/^http/, "ws")}/ws/${table}`);
      const next = () =>
        new Promise<Record<string, any>>((resolve) =>
          socket.addEventListener("message", (e) => resolve(JSON.parse(e.data)), { once: true }),
        );
      await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
      const ask = (message: object) => {
        const reply = next();
        socket.send(JSON.stringify(message));
        return reply;
      };
      const state = await ask({ type: "hello", token: localStorage.getItem("chip.device") });
      const host = state.table.hostId;
      const command = (c: object) => ask({ type: "command", id: "x", command: c });
      return [
        await command({ type: "act", playerId: host, street: "preflop", action: { type: "fold" } }),
        await command({ type: "leave", playerId: host }),
        await command({ type: "end", value: true }),
        JSON.stringify(state).includes(localStorage.getItem("chip.device") ?? "!"),
      ];
    },
    [code],
  );
  expect(replies.slice(0, 3)).toMatchObject([
    { type: "error" },
    { type: "error" },
    { type: "error" },
  ]);
  // Device secrets never come back over the wire.
  expect(replies[3]).toBe(false);
});

test("the host can run a table for people without phones", async ({ browser }) => {
  const { page: ana } = await openTable(browser);
  await ana.getByRole("button", { name: "Table", exact: true }).click();
  await ana.getByRole("dialog").getByLabel("Add someone without a phone").fill("Gus");
  await ana.getByRole("dialog").getByRole("button", { name: "Add", exact: true }).click();
  await expect(ana.getByRole("dialog").getByText("Gus")).toBeVisible();
  await ana.getByRole("button", { name: "Close" }).click();
  await press(ana, "Deal hand 1");
  await press(ana, "Call 5");
  await press(ana, "Act for Gus");
  await expect(panel(ana).getByText("Acting for Gus")).toBeVisible();
  await press(ana, "Check");
  await expect(ana.getByText("Flop", { exact: true })).toBeVisible();
});

test("phones catch up after losing their connection", async ({ browser }) => {
  const { page: ana, code } = await openTable(browser);
  const ben = await join(browser, code, "Ben");
  await ben.context().setOffline(true);
  await press(ana, "Deal hand 1");
  await press(ana, "Fold");
  await ben.context().setOffline(false);
  await shows(ben, 1005);
});

test("unknown tables say so", async ({ browser }) => {
  const page = await phone(browser);
  await page.goto("/t/ZZZZZ");
  await expect(page.getByRole("heading", { name: "Table not found" })).toBeVisible();
});

test("the TV view says so when its table has been deleted", async ({ browser }) => {
  const { code } = await openTable(browser);
  const tv = await phone(browser);
  // Tables take a week to expire, so answer the way the server does once one has.
  await tv.routeWebSocket(/\/ws\//, (socket) => socket.send(JSON.stringify({ type: "gone" })));
  await tv.goto(`/t/${code}/display`);
  await expect(tv.getByRole("heading", { name: "Table not found" })).toBeVisible();
});

test("the landing page leads to a new table or an existing one", async ({ browser }) => {
  const { code } = await openTable(browser);
  const page = await phone(browser);
  await page.goto("/");
  // Codes are read out loud and typed however people like.
  await page.getByLabel("Table code").fill(code.toLowerCase());
  await page.getByRole("button", { name: "Join" }).click();
  await expect(page).toHaveURL(new RegExp(`/t/${code}$`));

  await page.goto("/");
  await page.getByRole("link", { name: "Start a table" }).first().click();
  await expect(page.getByRole("heading", { name: "Start a table" })).toBeVisible();
});

test("a table waits for a slow page, and keeps what was typed", async ({ browser }) => {
  const page = await phone(browser);
  const slow = Promise.withResolvers<void>();
  await page.route(/\.js$/, async (route) => {
    await slow.promise;
    await route.continue();
  });
  await page.goto("/new", { waitUntil: "commit" });
  await page.getByLabel("Your name").fill("Ana");
  // The browser would send the form itself, and start nothing.
  await page.getByLabel("Your name").press("Enter");
  await expect(page.getByRole("button", { name: "Start table" })).toBeDisabled();
  await expect(page.getByLabel("Small blind")).toBeDisabled();
  slow.resolve();
  await page.getByRole("button", { name: "Start table" }).click();
  await expect(page).toHaveURL(/\/t\/\w{5}$/);
  await expect(panel(page).getByText("Ana", { exact: true })).toBeVisible();
});

test("a move sent down a dead connection is noticed, not shown as done", async ({ browser }) => {
  const { page: ana, code } = await openTable(browser);
  const ben = await phone(browser);
  let dead = false;
  await ben.routeWebSocket(/\/ws\//, (socket) => {
    const server = socket.connectToServer();
    socket.onMessage((data) => {
      if (!dead) server.send(data);
    });
    server.onMessage((data) => {
      if (!dead) socket.send(data);
    });
  });
  await ben.goto(`/t/${code}`);
  await ben.getByLabel("Your name").fill("Ben");
  await ben.getByRole("button", { name: "Take a seat" }).click();
  await shows(ben, 1000);
  await press(ana, "Deal hand 1");
  await press(ana, "Call 5");

  // Wi-Fi that drops without telling the browser: the socket still looks open.
  await expect(ben.getByTestId("pot").locator("[data-value]")).toHaveAttribute("data-value", "20");
  dead = true;
  await press(ben, "Check");
  await expect(ben.getByText("Flop", { exact: true })).toBeVisible();
  await expect(ben.getByText("Reconnecting…")).toBeVisible({ timeout: 10_000 });
  dead = false;
  await expect(ben.getByText("Reconnecting…")).toBeHidden({ timeout: 10_000 });
  await expect(ben.getByText("Before the flop")).toBeVisible();
  await press(ben, "Check");
  await expect(ana.getByText("Flop", { exact: true })).toBeVisible();
});

test("a name that can't be used is explained and stays in the box", async ({ browser }) => {
  const { code } = await openTable(browser);
  const ben = await phone(browser);
  await ben.goto(`/t/${code}`);
  const name = ben.getByLabel("Your name");
  const sit = ben.getByRole("button", { name: "Take a seat" });
  await name.fill("  ");
  await sit.click();
  await expect(ben.getByText("Use a name between 1 and 16 characters.")).toBeVisible();
  await name.fill("Ana");
  await sit.click();
  await expect(ben.getByText("Someone at the table already has that name.")).toBeVisible();
  await expect(name).toHaveValue("Ana");
});

test("Enter on a focused button presses that button, not the bet", async ({ browser }) => {
  const { page: ana, code } = await openTable(browser);
  await join(browser, code, "Ben");
  await press(ana, "Deal hand 1");
  await press(ana, "Raise");
  await panel(ana).getByRole("button", { name: "Back" }).focus();
  await ana.keyboard.press("Enter");
  await expect(panel(ana).getByRole("button", { name: "Call 5" })).toBeVisible();
  await shows(ana, 995);
});
