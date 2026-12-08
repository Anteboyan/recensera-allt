import { expect, test, type BrowserContext } from "@playwright/test";

import { logIn } from "./hjalp/mailpit";

async function hasSession(context: BrowserContext) {
  const cookies = await context.cookies();
  return cookies.some((c) => /^sb-.+-auth-token/.test(c.name));
}

test.describe("kontrollrummet", () => {
  test("skickar den som inte är inloggad till inloggningen", async ({ page }) => {
    await page.goto("/kontrollrum");
    await expect(page).toHaveURL("/kontrollrum/logga-in");
  });

  test("skickar även undersidor till inloggningen", async ({ page }) => {
    const response = await page.goto("/kontrollrum/finns-inte-an");
    await expect(page).toHaveURL("/kontrollrum/logga-in");
    expect(response?.ok()).toBe(true);
  });

  test("stänger ute och loggar ut en inloggad som inte är admin", async ({ page, context }) => {
    await logIn(page, "gast@lokal.test");
    await expect(page).toHaveURL("/kontrollrum/logga-in?fel=ingen-tillgang");
    await expect(page.getByText("Du har inte tillgång hit")).toBeVisible();
    expect(await hasSession(context)).toBe(false);

    await page.goto("/kontrollrum");
    await expect(page).toHaveURL("/kontrollrum/logga-in");
  });

  test("släpper in admin", async ({ page }) => {
    await logIn(page, "anton@lokal.test");
    await expect(page).toHaveURL("/kontrollrum");
    await expect(page.getByRole("heading", { level: 1, name: "Hej Anton" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Logga ut" })).toBeVisible();
  });

  test("admin som råkar hamna på ingen-tillgång förblir inloggad", async ({ page, context }) => {
    await logIn(page, "anton@lokal.test");
    await page.goto("/kontrollrum/auth/ingen-tillgang");
    await expect(page).toHaveURL("/kontrollrum");
    expect(await hasSession(context)).toBe(true);
  });

  test("Logga ut avslutar sessionen och skickar till startsidan", async ({ page, context }) => {
    await logIn(page, "anton@lokal.test");
    await expect(page).toHaveURL("/kontrollrum");
    await page.getByRole("button", { name: "Logga ut" }).click();
    await expect(page).toHaveURL("/");
    expect(await hasSession(context)).toBe(false);

    await page.goto("/kontrollrum");
    await expect(page).toHaveURL("/kontrollrum/logga-in");
  });
});
