import { expect, test, type Page } from "@playwright/test";

import { logIn } from "./hjalp/mailpit";

// Sakerna ligger kvar i den lokala databasen mellan körningar, så varje
// körning får egna namn.
const run = Date.now().toString(36);

function row(page: Page, namn: string) {
  return page
    .getByRole("listitem")
    .filter({ has: page.getByRole("link", { name: namn, exact: true }) });
}

async function createSak(page: Page, namn: string, beskrivning = "") {
  await page.goto("/kontrollrum/saker/ny");
  await page.getByLabel("Namn").fill(namn);
  if (beskrivning) await page.getByLabel("Beskrivning").fill(beskrivning);
  await page.getByRole("button", { name: "Spara" }).click();
}

test.describe("saker i kontrollrummet", () => {
  test.beforeEach(async ({ page }) => {
    await logIn(page, "anton@lokal.test");
    await expect(page).toHaveURL("/kontrollrum");
  });

  test("startsidan länkar till saker, där toppkategorierna syns", async ({ page }) => {
    await page.getByRole("link", { name: "Saker" }).click();
    await expect(page).toHaveURL("/kontrollrum/saker");
    await expect(page.getByRole("heading", { level: 1, name: "Saker" })).toBeVisible();
    await expect(row(page, "Tider")).toContainText("Synlig");
    await expect(row(page, "Händelser och ögonblick")).toBeVisible();
  });

  test("skapar en sak och visar den i svensk ordning", async ({ page }) => {
    const namn = `Äppelträd ${run}`;
    await createSak(page, namn, "Ett träd med äpplen.");
    await expect(page).toHaveURL("/kontrollrum/saker");
    await expect(row(page, namn)).toContainText("Synlig");

    // Svensk ordning: Ä kommer efter T, inte bland A.
    const names = await page.getByRole("listitem").getByRole("link").allTextContents();
    expect(names.indexOf(namn)).toBeGreaterThan(names.indexOf("Ting"));
  });

  test("ändrar namn och beskrivning", async ({ page }) => {
    const namn = `Testsak ${run}`;
    const nyttNamn = `Testsak ändrad ${run}`;
    await createSak(page, namn);
    await row(page, namn).getByRole("link").click();
    await expect(page.getByRole("heading", { level: 1, name: namn })).toBeVisible();
    await expect(page.getByLabel("Namn")).toHaveValue(namn);

    await page.getByLabel("Namn").fill(nyttNamn);
    await page.getByLabel("Beskrivning").fill("Ny beskrivning.");
    await page.getByRole("button", { name: "Spara" }).click();
    await expect(page).toHaveURL("/kontrollrum/saker");
    await expect(row(page, nyttNamn)).toBeVisible();
    await expect(row(page, namn)).toHaveCount(0);

    await row(page, nyttNamn).getByRole("link").click();
    await expect(page.getByLabel("Beskrivning")).toHaveValue("Ny beskrivning.");
  });

  test("Dölj gör saken dold", async ({ page }) => {
    const namn = `Dölj mig ${run}`;
    await createSak(page, namn);
    await row(page, namn).getByRole("link").click();
    await page.getByRole("button", { name: "Dölj" }).click();
    await expect(page).toHaveURL("/kontrollrum/saker");
    await expect(row(page, namn)).toContainText("Dold");
  });

  test("namnkrock ger ett svenskt felmeddelande", async ({ page }) => {
    await createSak(page, "tider");
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(
      "Det finns redan en sak som heter tider.",
    );
    await expect(page).toHaveURL("/kontrollrum/saker/ny");
  });

  test("två namn med samma slug går att spara båda", async ({ page }) => {
    await createSak(page, `Al ${run}`);
    await expect(page).toHaveURL("/kontrollrum/saker");
    await createSak(page, `Ål ${run}`);
    await expect(page).toHaveURL("/kontrollrum/saker");
    await expect(row(page, `Al ${run}`)).toBeVisible();
    await expect(row(page, `Ål ${run}`)).toBeVisible();
  });

  test("tomt namn stoppas", async ({ page }) => {
    await page.goto("/kontrollrum/saker/ny");
    await page.getByLabel("Namn").fill("!!!");
    await page.getByRole("button", { name: "Spara" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(
      "Namnet måste innehålla minst en bokstav (a–ö) eller siffra.",
    );
  });
});
