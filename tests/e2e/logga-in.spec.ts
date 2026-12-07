import { expect, test } from "@playwright/test";

import { getLoginLink, logIn } from "./hjalp/mailpit";

test.describe("inloggningssidan", () => {
  test("visar formuläret", async ({ page }) => {
    await page.goto("/kontrollrum/logga-in");
    await expect(page.getByRole("heading", { level: 1, name: "Logga in" })).toBeVisible();
    await expect(page.getByLabel("E-post")).toBeVisible();
    await expect(page.getByRole("button", { name: "Skicka inloggningslänk" })).toBeVisible();
  });

  test("bekräftar när formuläret skickas", async ({ page }) => {
    await page.goto("/kontrollrum/logga-in");
    await page.getByLabel("E-post").fill("anton@lokal.test");
    await page.getByRole("button", { name: "Skicka inloggningslänk" }).click();
    await expect(page.getByText("Kolla din e-post")).toBeVisible();
  });

  test("ger samma svar för en okänd adress", async ({ page }) => {
    await page.goto("/kontrollrum/logga-in");
    await page.getByLabel("E-post").fill("okand@lokal.test");
    await page.getByRole("button", { name: "Skicka inloggningslänk" }).click();
    await expect(page.getByText("Kolla din e-post")).toBeVisible();
  });
});

test.describe("inloggningslänken", () => {
  test("loggar in och skickar till kontrollrummet", async ({ page, context }) => {
    await logIn(page, "anton@lokal.test");
    await expect(page).toHaveURL("/kontrollrum");
    const cookies = await context.cookies();
    expect(cookies.some((c) => /^sb-.+-auth-token/.test(c.name))).toBe(true);
  });

  test("ger en svensk felsida när länken är ogiltig", async ({ page }) => {
    await page.goto("/kontrollrum/auth/bekrafta?token_hash=finns-inte&type=email");
    await expect(page).toHaveURL("/kontrollrum/auth/fel");
    await expect(page.getByRole("heading", { level: 1, name: "Länken fungerar inte" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Till inloggningen" })).toHaveAttribute(
      "href",
      "/kontrollrum/logga-in",
    );
  });

  test("ger felsidan när länken saknar token", async ({ page }) => {
    await page.goto("/kontrollrum/auth/bekrafta");
    await expect(page).toHaveURL("/kontrollrum/auth/fel");
  });

  test("en länk fungerar bara en gång", async ({ page, context }) => {
    await logIn(page, "anton@lokal.test");
    await expect(page).toHaveURL("/kontrollrum");
    const link = await getLoginLink("anton@lokal.test");
    await context.clearCookies();
    await page.goto(link);
    await expect(page).toHaveURL("/kontrollrum/auth/fel");
  });
});
