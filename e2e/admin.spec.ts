import { expect, test } from "@playwright/test";

test("the back office is locked, and the demo key opens it to look", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/accedi$/);
  await page.getByRole("button", { name: "Look around as a guest" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText("Demo · read only")).toBeVisible();
});

test("the demo sees the evening's timeline but cannot change a booking", async ({ page }) => {
  await page.goto("/admin/accedi");
  await page.getByRole("button", { name: "Look around as a guest" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText("covers", { exact: true })).toBeVisible();

  // The made-up guests book at random, so a service can stay empty (a quiet lunch, a closed Monday).
  // Walk dinner, then lunch, day by day for a week, until somebody is in the book.
  const strip = page.locator("button[title]").first();
  const florence = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" });
  search: for (let ahead = 0; ahead < 7; ahead++) {
    const day = florence.format(new Date(Date.now() + ahead * 86_400_000));
    for (const service of ["cena", "pranzo"]) {
      await page.goto(`/admin?d=${day}&s=${service}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      if (await strip.count()) break search;
    }
  }
  await strip.click();
  const card = page.locator("aside");
  await expect(card).toBeVisible();
  const action = card.getByRole("button", { name: /^(Seated|Left|Still here|Restore)$/ }).first();
  await action.click();
  await expect(card.getByText("The demo can look around, but not write in the book.")).toBeVisible();
});

test("every room of the back office opens for the demo", async ({ page }) => {
  await page.goto("/admin/accedi");
  await page.getByRole("button", { name: "Look around as a guest" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  for (const [name, heading] of [
    ["Chiusure", "Days off and closed rooms"],
    ["Carta", "The menu, as the guests read it"],
    ["Galleria", "The pictures on the wall"],
  ]) {
    await page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }
});
