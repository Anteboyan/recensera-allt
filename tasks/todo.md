# Att göra: grund

Ta en uppgift i taget, uppifrån. Bocka av först när kontrollen är grön. Stanna vid varje kontrollpunkt.

## Etapp 1: skelett lokalt

- [x] **T1. Skapa Next.js-projektet**
  - Krav: Next.js med App Router, TypeScript strict, ESLint och Prettier, pnpm. Senaste stabila versioner (kolla dokumentationen). Node-version låst i `.nvmrc` och `package.json` (`engines`).
  - Kontroll: `pnpm dev` startar, `pnpm lint` och `pnpm typecheck` passerar.
  - Filer: `package.json`, `tsconfig.json`, `.eslintrc*`/`eslint.config.*`, `.prettierrc`, `.nvmrc`, `.gitignore`, `src/app/*`

- [x] **T2. Svensk startsida och designvariabler**
  - Krav: `lang="sv"` i layout. Startsidan visar rubriken "Allt". `src/styles/tokens.css` med CSS-variabler för färg, typsnitt och avstånd (grå platshållare, riktig formgivning kommer senare). Ingen Tailwind.
  - Kontroll: sidan visar "Allt", HTML har `lang="sv"`.
  - Filer: `src/app/layout.tsx`, `src/app/page.tsx`, `src/styles/tokens.css`

- [x] **T3. Vitest och första enhetstest**
  - Krav: Vitest uppsatt. En liten hjälpfunktion `formatDatum()` som ger svenska datum ("7 december 2026"), med test.
  - Kontroll: `pnpm test` grönt.
  - Filer: `vitest.config.ts`, `src/lib/datum.ts`, `tests/unit/datum.test.ts`

- [x] **T4. Playwright och första klicktest**
  - Krav: Playwright uppsatt mot `localhost:3000`. Test: startsidan visar "Allt".
  - Kontroll: `pnpm test:e2e` grönt.
  - Filer: `playwright.config.ts`, `tests/e2e/startsida.spec.ts`

- [x] **T5. Kommandot `pnpm check`**
  - Krav: skript för lint, typecheck och test samlade i `pnpm check` (db-tester läggs till i etapp 2). README med kort beskrivning och kommandon.
  - Kontroll: `pnpm check` grönt.
  - Filer: `package.json`, `README.md`

**→ Kontrollpunkt 1.** Öppna pull request för etapp 1 och stanna.

## Etapp 2: databasen

- [x] **T6. Supabase lokalt**
  - Krav: Supabase CLI som dev-beroende, `supabase init`, skript `db:start`, `db:stop`, `db:reset`, `db:test`, `db:types`. Lokala nycklar i `.env.local`, mallen i `.env.example`.
  - Kontroll: `pnpm db:start` startar, `pnpm db:reset` körs utan fel.
  - Filer: `supabase/config.jsonc` (CLI 3 använder jsonc i stället för toml), `package.json`, `.env.example`

- [x] **T7. Tabellen `admins` och `is_admin()`**
  - Krav: migrering som skapar `admins (user_id uuid primary key references auth.users on delete cascade, skapad timestamptz default now())`. RLS på. Inga policies som låter `anon` eller `authenticated` läsa eller skriva tabellen. Funktionen `is_admin()` (security definer, säker `search_path`) returnerar sant om `auth.uid()` finns i `admins`. `grant execute` på funktionen till `authenticated`.
  - Kontroll: `pnpm db:reset` grönt. Tabellen syns i lokala panelen med RLS påslaget.
  - Filer: `supabase/migrations/<tid>_admins.sql`

- [x] **T8. pgTAP-tester för `admins`**
  - Krav: test att anonym användare inte kan läsa `admins`, att inloggad icke-admin inte kan läsa den, att `is_admin()` är falskt för icke-admin och sant för admin.
  - Kontroll: `pnpm db:test` grönt. Lägg till `db:test` i `pnpm check`.
  - Filer: `supabase/tests/admins.test.sql`, `package.json`

- [x] **T9. Seed för lokal admin**
  - Krav: `seed.sql` skapar en lokal testanvändare med en påhittad adress (till exempel `anton@lokal.test`) och lägger den i `admins`. Ingen riktig e-post i repot.
  - Kontroll: efter `pnpm db:reset` finns testanvändaren i `admins`.
  - Filer: `supabase/seed.sql`

- [x] **T10. Supabase-klienter och typer**
  - Krav: klient för server och för webbläsare enligt Supabase aktuella rekommendation för Next.js. `pnpm db:types` genererar `src/lib/supabase/types.ts`. `isAdmin()` i `src/lib/auth.ts`.
  - Kontroll: `pnpm typecheck` grönt. Enhetstest för `isAdmin()` med mockad klient.
  - Filer: `src/lib/supabase/*`, `src/lib/auth.ts`, `tests/unit/auth.test.ts`

**→ Kontrollpunkt 2.** Öppna pull request för etapp 2 och stanna.

## Etapp 3: inloggning

- [x] **T11. Inloggningssida**
  - Krav: `/kontrollrum/logga-in` med ett e-postfält och knappen "Skicka inloggningslänk". Bekräftelse: "Kolla din e-post", samma svar även för okänd e-post. Vanlig registrering avstängd i Supabase-konfigurationen (`supabase/config.jsonc` lokalt, CLI 3 använder jsonc). Lokal `site_url` är `http://localhost:3000`. Egen e-postmall som pekar på `/kontrollrum/auth/bekrafta` med token hash. Playwright kör med `workers: 1` (testen delar e-postlåda).
  - Kontroll: klicktest att sidan visas och att formuläret går att skicka.
  - Filer: `src/app/kontrollrum/logga-in/*`, `supabase/config.jsonc`, `supabase/templates/inloggningslank.html`, `playwright.config.ts`, `tests/e2e/logga-in.spec.ts`

- [x] **T12. Ta emot inloggningslänken**
  - Krav: route som tar emot länken från e-posten, skapar sessionen och skickar vidare till `/kontrollrum`. Felsida på svenska om länken är ogiltig eller gammal.
  - Kontroll: klicktest med lokal e-postlåda (Supabase CLI startar en): begär länk för testanvändaren, öppna länken, hamna på `/kontrollrum`.
  - Filer: `src/app/kontrollrum/auth/bekrafta/route.ts`, `src/app/kontrollrum/auth/fel/page.tsx`, `src/app/kontrollrum/page.tsx` (platshållare), `tests/e2e/hjalp/mailpit.ts`, `tests/e2e/logga-in.spec.ts`

- [x] **T13. Skydda kontrollrummet**
  - Krav: `/kontrollrum` och allt under (utom `logga-in` och `auth`) kräver inloggad admin. Ej inloggad skickas till `logga-in`. Inloggad icke-admin får "Du har inte tillgång hit" och loggas ut. Använd Next.js aktuella mekanism för att fånga förfrågningar (kolla dokumentationen). Kontrollrummet visar "Hej Anton" och en knapp "Logga ut".
  - Krav, forts.: proxyn (`src/proxy.ts`) förnyar sessionen med `getClaims()` och gör bara en snabb kontroll utan databasfråga. Den riktiga kontrollen görs i `requireAdmin()` som varje skyddad sida anropar. Seed får en påhittad icke-admin, `gast@lokal.test`.
  - Kontroll: klicktester för alla tre fallen. `pnpm build` grönt.
  - Filer: `src/proxy.ts`, `src/lib/supabase/proxy.ts`, `src/lib/auth.ts`, `src/app/kontrollrum/page.tsx`, `src/app/kontrollrum/auth/ingen-tillgang/route.ts`, `supabase/seed.sql`, `tests/e2e/kontrollrum.spec.ts`

- [x] **T14. Logga ut**
  - Krav: "Logga ut" avslutar sessionen och skickar till startsidan.
  - Kontroll: klicktest.
  - Filer: `src/app/kontrollrum/*`, `tests/e2e/kontrollrum.spec.ts`

**→ Kontrollpunkt 3.** Öppna pull request för etapp 3 och stanna. Visa Anton hur han loggar in lokalt och var den lokala e-postlådan finns.

## Etapp 4: ut på nätet

- [x] **T15. GitHub Actions**
  - Krav: arbetsflöde som på varje push och pull request kör `pnpm install`, startar lokal Supabase (utan tjänster vi inte använder), skapar `.env.local` från `supabase status -o env`, installerar Chromium och kör `pnpm check`, `pnpm build` och `pnpm test:e2e`. I CI körs klicktesten mot den byggda sajten (`pnpm start`), lokalt som förut mot `pnpm dev`. Inga hemligheter behövs på GitHub.
  - Kontroll: pull request visar gröna kontroller.
  - Filer: `.github/workflows/ci.yml`, `playwright.config.ts`

- [x] **T16. Koppla den skarpa databasen** *(fråga först, `/model opus`)*
  - Krav: Anton kör `pnpm exec supabase login` själv och ger projektets referens. `supabase link`, sedan `supabase db push --remote --dry-run` som Anton får se. Riktig `supabase db push --remote` först efter Antons klartecken. Obs: utan `--remote` körs `db push` mot den lokala databasen i Supabase CLI 3. Aldrig `--include-seed` och aldrig lokal konfiguration (`config.jsonc`) till molnet. Anton stänger av vanlig registrering i den skarpa panelen (du beskriver var). Kontrolleras i T18 när den publika nyckeln finns (`/auth/v1/settings` ska visa `disable_signup: true`).
  - Kontroll: tabellen `admins` och `is_admin()` finns i den skarpa databasen.
  - Filer: inga nya i repot

- [x] **T17. Anton som admin i produktion** *(fråga först, `/model opus`)*
  - Krav: skript `scripts/lagg-till-admin.ts` som tar e-post som argument, skapar användaren med bekräftad e-post om den inte finns och lägger den i `admins`. Körs av Anton en gång, *före* första inloggningen (inloggningen kan inte skapa konton). Körs med Node direkt (`node --env-file=.env.produktion.local scripts/lagg-till-admin.ts <e-post>`), inget nytt npm-paket. Servicenyckeln ligger bara i `.env.produktion.local` (stoppas av `.gitignore`) och raderas efteråt. Den får inget `NEXT_PUBLIC_`-namn, läggs inte i Vercel och importeras aldrig från `src/`. Ingen e-post sparas i repot.
  - Kontroll: test mot lokal databas (användare skapas, hamnar i `admins`, en andra körning ger inget fel). Skarpt: Anton finns i `admins`. Byt sedan tillbaka till `/model opusplan`.
  - Filer: `scripts/lagg-till-admin.ts`, `tests/unit/lagg-till-admin.test.ts`

- [x] **T18. Vercel** *(Anton gör kontot)*
  - Krav: Anton skapar Vercel-konto och kopplar repot. Miljövariablerna `NEXT_PUBLIC_SUPABASE_URL` och `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` läggs in för Production och Preview före första bygget. I Supabase-panelen: Site URL sätts till den skarpa Vercel-adressen och e-postmallen från `supabase/templates/inloggningslank.html` klistras in för inloggningslänk (Anton gör det, du beskriver var). Inloggning görs bara skarpt och lokalt, inte på förhandsadresser (de delar den skarpa databasen). Supabase kräver egen SMTP för att mallen ska gå att ändra, så e-posten skickas via Resend (avsändare `onboarding@resend.dev` tills en egen domän finns, vilket bara når adressen Resend-kontot är registrerat med). Nyckeln ligger bara i Supabase-panelen.
  - Kontroll: en pull request får en förhandsadress som visar "Allt", `main` får skarp adress.
  - Filer: eventuellt `vercel.json` (bara om det behövs)

- [x] **T19. Prova skarpt**
  - Krav: Anton loggar in på den skarpa adressen. Uppdatera `SPEC.md` (grund: klar) och skriv en kort sammanfattning av vad som byggts. Notera inför sakregister att förhandsversioner och skarp sajt delar databas, så migreringar i en pull request behöver en lösning.
  - Kontroll: Anton når `/kontrollrum` skarpt, en annan e-post gör det inte.
  - Filer: `SPEC.md`, `README.md`

**→ Kontrollpunkt 4: grund klar.** Stanna. Nästa steg är specen för sakregister.
