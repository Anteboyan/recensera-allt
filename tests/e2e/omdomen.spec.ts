import { expect, test, type Page } from "@playwright/test";

import { logIn } from "./hjalp/mailpit";

// Den lokala databasen töms inte mellan körningar, så varje körning får egna
// namn, och det som ändras i seed.sql:s profiler ställs tillbaka efteråt.
const run = Date.now().toString(36);

// Från supabase/seed.sql.
const ANTONS_SMEKNAMN = "Anton lokalt";
const GASTENS_SMEKNAMN = "Gästen";

async function saveSmeknamn(page: Page, smeknamn: string) {
  await page.getByLabel("Smeknamn").fill(smeknamn);
  await page.getByRole("button", { name: "Spara" }).click();
}

test.describe("min profil", () => {
  test("startsidan länkar till Min profil, där smeknamnet går att byta", async ({ page }) => {
    await logIn(page, "anton@lokal.test");
    await expect(page).toHaveURL("/kontrollrum");
    await page.getByRole("link", { name: "Min profil" }).click();
    await expect(page).toHaveURL("/kontrollrum/profil");
    await expect(page.getByRole("heading", { level: 1, name: "Min profil" })).toBeVisible();

    try {
      const nytt = `Anton ${run}`;
      await saveSmeknamn(page, `  ${nytt} `);
      await expect(page.getByText("Smeknamnet är sparat.")).toBeVisible();
      await page.reload();
      await expect(page.getByLabel("Smeknamn")).toHaveValue(nytt);

      // Ett taget smeknamn stoppas av databasen, oavsett skiftläge.
      await saveSmeknamn(page, GASTENS_SMEKNAMN.toLocaleUpperCase("sv"));
      await expect(page.getByRole("main").getByRole("alert")).toHaveText(
        "Smeknamnet är redan taget.",
      );
      await page.reload();
      await expect(page.getByLabel("Smeknamn")).toHaveValue(nytt);

      // För kort stoppas innan något skickas till databasen.
      await saveSmeknamn(page, " Ö ");
      await expect(page.getByRole("main").getByRole("alert")).toHaveText(
        "Smeknamnet behöver vara minst 2 tecken.",
      );
    } finally {
      await page.goto("/kontrollrum/profil");
      await saveSmeknamn(page, ANTONS_SMEKNAMN);
      await expect(page.getByText("Smeknamnet är sparat.")).toBeVisible();
    }
  });

  test("visar ett tomt fält för den som saknar profil", async ({ page }) => {
    await logIn(page, "ny@lokal.test");
    await expect(page).toHaveURL("/kontrollrum");
    await page.goto("/kontrollrum/profil");
    await expect(page.getByLabel("Smeknamn")).toHaveValue("");
  });
});
