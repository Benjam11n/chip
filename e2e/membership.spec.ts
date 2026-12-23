import { expect, test } from "@playwright/test";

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

test("undo keeps late arrivals and sit-out choices, including after a reload", async ({
  browser,
}) => {
  const { page: ana, code } = await openTable(browser);
  const ben = await join(browser, code, "Ben");
  await press(ana, "Deal hand 1");
  await press(ana, "Call 5");
  await potShows(ben, 20);
  const cat = await join(browser, code, "Cat");
  const row = await editPlayer(ben, "Ben");
  await row.getByRole("button", { name: "Sit out" }).click();
  await expect(row).toContainText("Sitting out");
  await ben.getByRole("button", { name: "Close" }).click();
  await ana.reload();
  await press(ana, "Undo last");
  await potShows(cat, 15);
  await press(ana, "Fold");
  await expect(panel(ben).getByRole("button", { name: "Deal me back in" })).toBeVisible();
  await press(cat, "Deal hand 2");
  await shows(cat, 995);
  await shows(ana, 985);
  await shows(ben, 1005);
  await expect(panel(ben).getByRole("button", { name: /Call|Check|Fold/ })).toHaveCount(0);
});

test("a returning host keeps their chips but the successor controls ending and reopening", async ({
  browser,
}) => {
  const { page: ana, code } = await openTable(browser);
  const ben = await join(browser, code, "Ben");
  await press(ana, "Deal hand 1");
  const row = await editPlayer(ana, "Ana");
  await row.getByRole("button", { name: "Leave table" }).click();
  await row.getByRole("button", { name: "Yes, leave" }).click();
  await shows(ben, 1005);
  await takeSeat(ana, code, "Ana", 995);
  await ben.getByRole("button", { name: "Table", exact: true }).click();
  await ben.getByRole("tab", { name: "Settings" }).click();
  await ben.getByRole("button", { name: "End game" }).click();
  await expect(ana.getByRole("listitem")).toHaveText([/Ben.*1,005/, /Ana.*995/]);
  await expect(ana.getByRole("button", { name: "Keep playing" })).toHaveCount(0);
  await ben.reload();
  await ben.getByRole("button", { name: "Keep playing" }).click();
  await press(ana, "Deal hand 2");
  await shows(ben, 1000);
  await shows(ana, 985);
});

test("the TV follows blind changes, a fold and a host undo without taking a seat", async ({
  browser,
}) => {
  const { page: ana, code } = await openTable(browser);
  const tv = await phone(browser);
  await tv.setViewportSize({ width: 1440, height: 900 });
  await tv.goto(`/t/${code}/display`);
  const ben = await join(browser, code, "Ben");
  await expect(tv.getByText("Ben", { exact: true })).toBeVisible();

  await ana.getByRole("button", { name: "Table", exact: true }).click();
  await ana.getByRole("tab", { name: "Settings" }).click();
  await ana.getByLabel("Small blind").fill("25");
  await ana.getByLabel("Big blind").fill("50");
  await ana.getByRole("button", { name: "Change blinds" }).click();
  await expect(tv.getByText(/Blinds 25.*50/)).toBeVisible();
  await ana.getByRole("button", { name: "Close" }).click();
  await press(ben, "Deal hand 1");
  await potShows(tv, 75);
  await press(ana, "Fold");
  await expect(tv.getByText("Ben wins 50")).toBeVisible();
  await press(ana, "Undo last");
  await potShows(tv, 75);
  await expect(tv.getByText("Ben wins 50")).toHaveCount(0);
  await shows(ben, 950);
  await shows(ana, 975);
});
