import { expect, test } from "@playwright/test";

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
