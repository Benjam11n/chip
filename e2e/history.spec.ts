import { expect, test } from "@playwright/test";

import { editPlayer, join, openTable, phone, potShows, press, shows } from "./support.ts";

test("a queued purchase survives undo and reload, and a visitor can review the finished game", async ({
  browser,
}) => {
  const { page: ana, code } = await openTable(browser);
  const ben = await join(browser, code, "Ben");
  await press(ana, "Deal hand 1");
  await press(ana, "Call 5");
  await potShows(ben, 20);
  const row = await editPlayer(ana, "Ben");
  await row.getByRole("button", { name: "Buy 1,000 chips" }).click();
  await expect(row).toContainText("+1,000 next hand");
  await ana.getByRole("button", { name: "Close" }).click();
  await press(ana, "Undo last");
  await potShows(ben, 15);
  await ben.reload();
  await shows(ben, 990);
  await press(ana, "Fold");
  await shows(ben, 2005);
  await press(ana, "Undo last");
  await shows(ben, 990);
  await press(ana, "Fold");
  await shows(ben, 2005);

  await press(ben, "Deal hand 2");
  await press(ben, "Fold");
  await shows(ana, 1000);
  await ana.getByRole("button", { name: "Table", exact: true }).click();
  await ana.getByRole("tab", { name: "Settings" }).click();
  await ana.getByRole("button", { name: "End game" }).click();
  await expect(ben.getByRole("heading", { name: "Final chips" })).toBeVisible();

  const visitor = await phone(browser);
  await visitor.goto(`/t/${code}`);
  await visitor.getByRole("button", { name: "View history" }).click();
  const history = visitor.getByRole("dialog");
  await expect(history.getByText("Ben folded")).toBeVisible();
  await expect(history.getByText("Ben bought 1,000 for next hand")).toBeVisible();
  // Both of Ana's mistakes share a line with the move that replaced them.
  await expect(history.getByText("Ana called 5 folded folded", { exact: true })).toBeVisible();
  await expect(history.getByText(/undid|took back/)).toHaveCount(0);
  await expect(history.getByText("Hand 1")).toBeVisible();
  await expect(ben.getByRole("heading", { name: "Final chips" })).toBeVisible();
});

for (const layout of ["phone", "desktop"]) {
  test(`a long History tab scrolls to the oldest event on ${layout}`, async ({
    browser,
    browserName,
  }) => {
    const { page } = await openTable(browser);
    if (layout === "desktop") await page.setViewportSize({ width: 1280, height: 720 });
    // Repeat the opening event so the list exceeds the available height on either layout.
    await page.routeWebSocket(/\/ws\//, (socket) => {
      const server = socket.connectToServer();
      server.onMessage((data) => {
        if (data === "pong") return socket.send(data);
        const msg = JSON.parse(String(data));
        if (msg.type === "state")
          msg.log = Array.from({ length: 100 }, (_, i) => ({ ...msg.log[0], id: 100 - i }));
        socket.send(JSON.stringify(msg));
      });
    });
    await page.reload();
    await shows(page, 1000);
    if (layout === "phone") await page.getByRole("button", { name: "Table", exact: true }).click();
    const tab = page.getByRole("tab", { name: "History" });
    await tab.click();
    const list = page.getByRole("tabpanel", { name: "History" });
    const items = list.getByRole("listitem");
    await expect(items).toHaveCount(100);
    await expect(items.last()).not.toBeInViewport();
    if (browserName === "webkit") {
      // Mobile WebKit has no Playwright wheel input. Scroll the panel itself.
      await list.evaluate((panel) => panel.scrollTo(0, panel.scrollHeight));
    } else {
      await items.nth(2).hover();
      await page.mouse.wheel(0, 5000);
    }
    await expect(items.last()).toBeInViewport({ timeout: 2500 });
    await expect(tab).toBeInViewport();
  });
}
