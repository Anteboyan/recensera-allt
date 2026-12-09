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

test.describe("alias och taggar i kontrollrummet", () => {
  test.beforeEach(async ({ page }) => {
    await logIn(page, "anton@lokal.test");
    await expect(page).toHaveURL("/kontrollrum");
  });

  async function openNySak(page: Page, namn: string) {
    await createSak(page, namn);
    await expect(page).toHaveURL("/kontrollrum/saker");
    await row(page, namn).getByRole("link").click();
    await expect(page.getByRole("heading", { level: 1, name: namn })).toBeVisible();
  }

  test("lägger till och tar bort alias", async ({ page }) => {
    const namn = `Måndag ${run}`;
    const alias = `Måndagar ${run}`;
    await openNySak(page, namn);

    const aliasLista = page.getByRole("list", { name: "Alias" });
    await page.getByLabel("Nytt alias").fill(alias);
    await page.getByRole("button", { name: "Lägg till alias" }).click();
    await expect(aliasLista.getByRole("listitem")).toHaveText([new RegExp(alias)]);
    await expect(page.getByLabel("Nytt alias")).toHaveValue("");

    await page.getByRole("button", { name: `Ta bort aliaset ${alias}` }).click();
    await expect(aliasLista.getByRole("listitem")).toHaveCount(0);
  });

  test("alias som krockar med en sak eller ett alias ger svenskt felmeddelande", async ({
    page,
  }) => {
    const namn = `Krocksak ${run}`;
    const alias = `Krockalias ${run}`;
    await openNySak(page, namn);

    await page.getByLabel("Nytt alias").fill("tider");
    await page.getByRole("button", { name: "Lägg till alias" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(
      "Det finns redan en sak som heter tider.",
    );

    await page.getByLabel("Nytt alias").fill(alias);
    await page.getByRole("button", { name: "Lägg till alias" }).click();
    await expect(page.getByRole("list", { name: "Alias" })).toContainText(alias);

    // En ny sak som heter som aliaset stoppas, oavsett skiftläge.
    await createSak(page, alias.toLowerCase());
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(
      `Det finns redan ett alias som heter ${alias.toLowerCase()}.`,
    );
  });

  test("skapar en ny tagg, återanvänder den och tar bort den från saken", async ({ page }) => {
    const forsta = `Taggsak ett ${run}`;
    const andra = `Taggsak två ${run}`;
    const tagg = `jobbigt ${run}`;

    await openNySak(page, forsta);
    const taggLista = page.getByRole("list", { name: "Taggar" });
    await page.getByLabel("Tagg", { exact: true }).fill(tagg);
    await page.getByRole("button", { name: "Lägg till tagg" }).click();
    await expect(taggLista.getByRole("listitem")).toHaveText([new RegExp(tagg)]);

    // Samma tagg igen ger ett felmeddelande.
    await page.getByLabel("Tagg", { exact: true }).fill(tagg.toUpperCase());
    await page.getByRole("button", { name: "Lägg till tagg" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(
      `Saken har redan taggen ${tagg}.`,
    );

    // En annan sak får samma tagg, oavsett skiftläge, utan att en ny skapas.
    await openNySak(page, andra);
    await page.getByLabel("Tagg", { exact: true }).fill(`  ${tagg.toUpperCase()} `);
    await page.getByRole("button", { name: "Lägg till tagg" }).click();
    await expect(page.getByRole("list", { name: "Taggar" }).getByRole("listitem")).toHaveText([
      new RegExp(tagg),
    ]);

    await page.getByRole("button", { name: `Ta bort taggen ${tagg}` }).click();
    await expect(page.getByRole("list", { name: "Taggar" }).getByRole("listitem")).toHaveCount(0);
  });
});

test.describe("hjälp med slarvfel i namn", () => {
  test.beforeEach(async ({ page }) => {
    await logIn(page, "anton@lokal.test");
    await expect(page).toHaveURL("/kontrollrum");
  });

  test("frågar om ett citattecken utan partner och använder förslaget", async ({ page }) => {
    const namn = `Morgonljus ${run}`;
    await createSak(page, `"${namn}`, "Ljuset tidigt på morgonen.");
    const fraga = page.getByRole("main").getByRole("status");
    await expect(fraga).toContainText(
      `Namnet börjar med ett citattecken som saknar sin partner. Menade du ${namn}?`,
    );
    // Inget är sparat än, och det som skrevs finns kvar.
    await expect(page).toHaveURL("/kontrollrum/saker/ny");
    await expect(page.getByLabel("Beskrivning")).toHaveValue("Ljuset tidigt på morgonen.");

    await fraga.getByRole("button", { name: `Använd ”${namn}”` }).click();
    await expect(page).toHaveURL("/kontrollrum/saker");
    await expect(row(page, namn)).toBeVisible();
  });

  test("sparar som det skrevs när man väljer det", async ({ page }) => {
    const namn = `Kvällssol ${run}.`;
    await createSak(page, namn);
    const fraga = page.getByRole("main").getByRole("status");
    await expect(fraga).toContainText("Namnet slutar med en punkt.");
    await fraga.getByRole("button", { name: "Spara som jag skrev" }).click();
    await expect(page).toHaveURL("/kontrollrum/saker");
    await expect(row(page, namn)).toBeVisible();
  });

  test("förslaget för ett alias kan leda till en vanlig krock", async ({ page }) => {
    const namn = `Aliasfråga ${run}`;
    await createSak(page, namn);
    await expect(page).toHaveURL("/kontrollrum/saker");
    await row(page, namn).getByRole("link").click();

    await page.getByLabel("Nytt alias").fill('tider"');
    await page.getByRole("button", { name: "Lägg till alias" }).click();
    const fraga = page.getByRole("main").getByRole("status");
    await expect(fraga).toContainText(
      "Aliaset slutar med ett citattecken som saknar sin partner. Menade du tider?",
    );
    await fraga.getByRole("button", { name: "Använd ”tider”" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(
      "Det finns redan en sak som heter tider.",
    );
    await expect(page.getByRole("list", { name: "Alias" }).getByRole("listitem")).toHaveCount(0);
  });
});
