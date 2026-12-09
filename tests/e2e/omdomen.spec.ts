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
  await page.getByRole("button", { name: "Spara", exact: true }).click();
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

// Skapar en sak och öppnar dess sida i kontrollrummet.
async function openNySak(page: Page, namn: string) {
  await page.goto("/kontrollrum/saker/ny");
  await page.getByLabel("Namn").fill(namn);
  await page.getByRole("button", { name: "Spara", exact: true }).click();
  await expect(page).toHaveURL("/kontrollrum/saker");
  await page.getByRole("link", { name: namn, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: namn })).toBeVisible();
}

function betyg(page: Page, varde: number) {
  return page.getByRole("radio", { name: String(varde), exact: true });
}

test.describe("ditt omdöme", () => {
  test("skriver, ändrar, döljer och visar ett omdöme igen", async ({ page }) => {
    await logIn(page, "anton@lokal.test");
    await expect(page).toHaveURL("/kontrollrum");
    await openNySak(page, `Måndag ${run}`);
    await expect(page.getByRole("heading", { level: 2, name: "Ditt omdöme" })).toBeVisible();

    // Teckenräknaren visar hur mycket som saknas, och inget när det räcker.
    const text = page.getByLabel("Text");
    await text.fill("a".repeat(117));
    await expect(page.getByText("23 tecken kvar till 140")).toBeVisible();
    const omdome = `Måndagar börjar alltid för tidigt. ${"Kaffet hjälper lite. ".repeat(6)}`;
    await text.fill(omdome);
    await expect(page.getByText(/tecken kvar till 140/)).toHaveCount(0);

    await betyg(page, 2).check();
    await page.getByLabel("Rubrik (frivillig)").fill("Veckans tyngsta dag");
    await page.getByRole("button", { name: "Spara omdömet" }).click();
    await expect(page.getByText("Omdömet är sparat.")).toBeVisible();

    await page.reload();
    await expect(betyg(page, 2)).toBeChecked();
    await expect(page.getByLabel("Rubrik (frivillig)")).toHaveValue("Veckans tyngsta dag");
    await expect(text).toHaveValue(omdome.trim());

    // Ändra betyget till 3.
    await betyg(page, 3).check();
    await page.getByRole("button", { name: "Spara ändringen" }).click();
    await expect(page.getByText("Omdömet är sparat.")).toBeVisible();
    await page.reload();
    await expect(betyg(page, 3)).toBeChecked();

    // Dölj och visa igen. Inget raderas.
    await page.getByRole("button", { name: "Dölj omdömet" }).click();
    await expect(page.getByText("Omdömet är dolt.")).toBeVisible();
    await page.getByRole("button", { name: "Visa igen" }).click();
    await expect(page.getByRole("button", { name: "Dölj omdömet" })).toBeVisible();
    await expect(page.getByText("Omdömet är dolt.")).toHaveCount(0);
    await expect(betyg(page, 3)).toBeChecked();
  });

  test("stoppar en text under 140 tecken med ett meddelande på svenska", async ({ page }) => {
    await logIn(page, "anton@lokal.test");
    await expect(page).toHaveURL("/kontrollrum");
    await openNySak(page, `Tisdag ${run}`);

    await betyg(page, 4).check();
    await page.getByLabel("Text").fill(`  ${"ö".repeat(139)}  `);
    await expect(page.getByText("1 tecken kvar till 140")).toBeVisible();
    await page.getByRole("button", { name: "Spara omdömet" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(
      "Texten behöver vara minst 140 tecken.",
    );
    // Det som skrevs finns kvar att fortsätta på.
    await expect(page.getByLabel("Text")).toHaveValue(`  ${"ö".repeat(139)}  `);
  });

  test("länkar till Min profil när profil saknas", async ({ page }) => {
    await logIn(page, "ny@lokal.test");
    await expect(page).toHaveURL("/kontrollrum");
    await page.goto("/kontrollrum/saker");
    await page.getByRole("link", { name: "Tider", exact: true }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Ditt omdöme" })).toBeVisible();
    await expect(page.getByLabel("Text")).toHaveCount(0);

    await page.getByRole("main").getByRole("link", { name: "Min profil" }).click();
    await expect(page).toHaveURL("/kontrollrum/profil");
  });
});
