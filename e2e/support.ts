import { type Browser, expect, type Page } from "@playwright/test";

/** Each player gets their own browser context, so their own device token. */
export async function phone(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  page.on("pageerror", (error) => {
    throw error;
  });
  return page;
}

export async function openTable(browser: Browser, host = "Ana") {
  const page = await phone(browser);
  await page.goto("/new");
  await page.getByLabel("Your name").fill(host);
  await page.getByRole("button", { name: "Open the table" }).click();
  await expect(page).toHaveURL(/\/t\/\w{5}$/);
  return { page, code: page.url().slice(-5) };
}

export async function join(browser: Browser, code: string, name: string) {
  return takeSeat(await phone(browser), code, name);
}

export async function takeSeat(page: Page, code: string, name: string, chips = 1000) {
  await page.goto(`/t/${code}`);
  await page.getByLabel("Your name").fill(name);
  await page.getByRole("button", { name: "Take a seat" }).click();
  await shows(page, chips);
  return page;
}

export const panel = (page: Page) => page.getByRole("region", { name: "Your chips" });
export const stack = (page: Page) => panel(page).getByTestId("my-stack");
export const press = (page: Page, name: string | RegExp) =>
  panel(page).getByRole("button", { name }).click();

export const shows = (page: Page, chips: number) =>
  expect(stack(page).locator("[data-value]")).toHaveAttribute("data-value", String(chips));

export const potShows = (page: Page, amount: number) =>
  expect(page.getByTestId("pot").locator("[data-value]")).toHaveAttribute(
    "data-value",
    String(amount),
  );

export async function editPlayer(page: Page, name: string) {
  await page.getByRole("button", { name: "Table", exact: true }).click();
  const row = page.getByRole("listitem").filter({ hasText: name });
  await row.getByRole("button", { name: "Edit" }).click();
  return row;
}
