import { expect, type Page } from "@playwright/test";

// Den lokala e-postlådan som Supabase CLI startar (Mailpit).
const MAILPIT = "http://127.0.0.1:54324/api/v1";

export async function clearMailbox() {
  await fetch(`${MAILPIT}/messages`, { method: "DELETE" });
}

// Väntar in senaste brevet till adressen och returnerar inloggningslänken i det.
export async function getLoginLink(email: string): Promise<string> {
  let link = "";
  await expect
    .poll(
      async () => {
        const query = encodeURIComponent(`to:${email}`);
        const search = await fetch(`${MAILPIT}/search?query=${query}&limit=1`).then((r) =>
          r.json(),
        );
        const id = search.messages?.[0]?.ID;
        if (!id) return "";
        const message = await fetch(`${MAILPIT}/message/${id}`).then((r) => r.json());
        const match = /href="([^"]*\/kontrollrum\/auth\/bekrafta[^"]*)"/.exec(message.HTML ?? "");
        link = match ? match[1].replaceAll("&amp;", "&") : "";
        return link;
      },
      { message: `inget inloggningsbrev till ${email}` },
    )
    .not.toBe("");
  return link;
}

// Fyller i och skickar inloggningsformuläret tills "Kolla din e-post" syns.
// Lokalt släpper Supabase bara ett brev per sekund och adress
// (max_frequency i config.jsonc), så försök igen om förra testet nyss bad om ett.
export async function requestLoginLink(page: Page, email: string) {
  await expect(async () => {
    await page.goto("/kontrollrum/logga-in");
    await page.getByLabel("E-post").fill(email);
    await page.getByRole("button", { name: "Skicka inloggningslänk" }).click();
    await expect(page.getByText("Kolla din e-post")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
}

// Hela flödet: begär länk, hämta den i e-postlådan och öppna den.
export async function logIn(page: Page, email: string) {
  await clearMailbox();
  await requestLoginLink(page, email);
  await page.goto(await getLoginLink(email));
}
