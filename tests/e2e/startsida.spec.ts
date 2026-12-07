import { expect, test } from "@playwright/test";

test("startsidan visar rubriken Allt på svenska", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Allt" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "sv");
});
