import { expect, test } from "@playwright/test";

import { editPlayer, join, openTable, panel, potShows, press, shows } from "./support.ts";

test("a short stack can win the main pot while only the deep stacks split the side pot", async ({
  browser,
}) => {
  const { page: ana, code } = await openTable(browser);
  const ben = await join(browser, code, "Ben");
  const cat = await join(browser, code, "Cat");
  for (const page of [ana, ben]) {
    const row = await editPlayer(page, "(you)");
    await row.getByRole("button", { name: "Buy 1,000" }).click();
    await expect(row).toContainText("In for 2,000");
    await page.getByRole("button", { name: "Close" }).click();
    await shows(page, 2000);
  }
  await press(ana, "Deal hand 1");
  await press(ana, "Raise");
  await press(ana, /^All in$/);
  await press(ana, "All in 2,000");
  await press(ben, "Call 1,995");
  await press(cat, "Call 990");

  await expect(panel(ben).getByRole("heading")).toContainText("main pot of 3,000");
  await press(ben, "Cat");
  await press(ben, "Pay the pot");
  await shows(cat, 3000);
  await cat.reload();
  await potShows(cat, 2000);
  await expect(panel(cat).getByRole("heading")).toContainText("side pot of 2,000");
  await expect(panel(cat).getByRole("button", { name: "You", exact: true })).toHaveCount(0);
  await expect(panel(cat).getByRole("button", { name: "Pay the pot" })).toBeDisabled();
  await press(cat, "Ben");
  await press(cat, "Ana");
  await press(cat, "Split 2 ways");
  await shows(ana, 1000);
  await shows(ben, 1000);
  await shows(cat, 3000);
  await expect(panel(ana).getByRole("button", { name: "Deal hand 2" })).toBeEnabled();
});

test("undo reverses a payout on every phone and a busted player can rebuy after correction", async ({
  browser,
}) => {
  const { page: ana, code } = await openTable(browser);
  const ben = await join(browser, code, "Ben");
  await press(ana, "Deal hand 1");
  await press(ana, "Raise");
  await press(ana, /^All in$/);
  await press(ana, "All in 1,000");
  await press(ben, "Call 990");
  await press(ben, "Ana");
  await press(ben, "Pay the pot");
  await shows(ana, 2000);
  await press(ana, "Undo last");
  await potShows(ben, 2000);
  await shows(ana, 0);
  await press(ana, "Ben");
  await press(ana, "Pay the pot");
  await shows(ben, 2000);
  await press(ana, "Buy 1,000 more");
  await press(ben, "Deal hand 2");
  await shows(ana, 990);
  await shows(ben, 1995);
  await potShows(ana, 15);
});
