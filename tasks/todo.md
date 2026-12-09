# Att göra: sakregister

Ta en uppgift i taget, uppifrån. Bocka av först när kontrollen är grön. Stanna vid varje kontrollpunkt. Grundens uppgifter (T1–T19) ligger i `tasks/arkiv/grund-todo.md`.

## Etapp 5: testmiljö

- [x] **T22a. Inloggningslänken följer adressen** *(görs först, mallen behövs i T20)*
  - Krav: `sendLoginLink` skickar `emailRedirectTo` till `<adress>/kontrollrum/auth/bekrafta`. Adressen väljs av en ren funktion: förhandsadress (`VERCEL_ENV=preview`) ger `https://` + `VERCEL_BRANCH_URL`, skarpt ger `https://` + `VERCEL_PROJECT_PRODUCTION_URL`, annars adressen i anropet. Mallen använder `{{ .RedirectTo }}`. Lokala `additional_redirect_urls` släpper igenom `localhost:3000`. Den skarpa panelen rörs inte.
  - Kontroll: enhetstest för adressfunktionen, klicktesterna för inloggning gröna lokalt.
  - Filer: `src/lib/inloggning-adress.ts`, `src/app/kontrollrum/logga-in/actions.ts`, `supabase/templates/inloggningslank.html`, `supabase/config.jsonc`, `tests/unit/inloggning-adress.test.ts`

- [x] **T20. Skapa staging-projektet** *(Anton gör det, fråga först)*
  - Krav: Anton skapar ett nytt Supabase-projekt i EU, till exempel `recensera-allt-staging`. Samma inställningar som det skarpa: Data API på, automatisk API-åtkomst för nya tabeller av, automatisk RLS på, vanlig registrering av, SMTP via Resend, e-postmallen från `supabase/templates/inloggningslank.html` (versionen från T22a). Du beskriver var i panelen. Kontrollera gratisnivåns gränser (antal projekt, när ett projekt pausas) i aktuell dokumentation.
  - Kontroll: projektet finns och `/auth/v1/settings` visar `disable_signup: true`.
  - Filer: inga i repot

- [x] **T21. Migreringar och admin i staging** *(fråga först)*
  - Krav: `supabase link` mot staging, `db push --remote --dry-run` som Anton får se, sedan riktig push. `scripts/lagg-till-admin.ts` körs mot staging med en egen fil `.env.staging.local` (stoppas av `.gitignore`, raderas efteråt). Länka tillbaka till det skarpa projektet efteråt, eller skriv i README vilket projekt som är länkat.
  - Kontroll: `admins` och `is_admin()` finns i staging, Anton finns i `admins`.
  - Filer: `.gitignore` (om `.env.staging.local` inte redan stoppas)

- [x] **T22. Förhandsadresserna pekar på staging** *(Anton gör det i Vercel och Supabase, fråga först)*
  - Krav: i Vercel får miljön Preview stagings `NEXT_PUBLIC_SUPABASE_URL` och `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Production rörs inte. I stagings panel: Site URL (etappens grenadress) och tillåten omdirigering `https://*-<team-slug>.vercel.app/**` (jokertecken stöds enligt Supabases dokumentation, kontrollerat 8 december 2026). Bygg om en förhandsadress efteråt.
  - Kontroll: Anton loggar in på en förhandsadress och når `/kontrollrum`. Den skarpa adressen fungerar som förut.
  - Filer: inga i repot

- [x] **T23. Skriv ner rutinen**
  - Krav: rutinen för migreringar (lokalt och CI, staging med dry-run, skarpt före merge, bara tilläggande migreringar) i `README.md` under "Skarpt" och kort i `CLAUDE.md`. Ta bort meningen om att förhandsadresser delar den skarpa databasen.
  - Kontroll: Anton läser och känner igen stegen.
  - Filer: `README.md`, `CLAUDE.md`

**→ Kontrollpunkt 5.** Öppna pull request för etapp 5 och stanna.

## Etapp 6: saker

- [x] **T24. `slugify()`**
  - Krav: `slugify(namn)` enligt specen: små bokstäver, å och ä blir a, ö blir o, allt annat än a–z och 0–9 blir bindestreck, inga bindestreck i kanterna. Test först.
  - Kontroll: `pnpm test` grönt med fall som "Första måndagen på året", "Ljud i köket", "  Åre  " och "Göteborg/Mölndal".
  - Filer: `src/lib/slug.ts`, `tests/unit/slug.test.ts`

- [x] **T25. Tabellen `saker`**
  - Krav: migrering med enum `sak_status`, tabellen enligt specen, unikt index på `lower(trim(namn))` och på `slug`, RLS och grants i samma fil (`select` till `anon` och `authenticated`, `insert` och `update` till `authenticated`, ingen `delete`). Regler: besökare ser bara `synlig`, admin ser allt och får skriva. Kontrollera om svensk ICU-sortering finns i Supabase. `pnpm db:types` efteråt. pgTAP först.
  - Kontroll: `pnpm db:test` grönt med test för läsning per roll, skrivning per roll, att ingen kan radera och att namn krockar oavsett skiftläge.
  - Filer: `supabase/migrations/<tid>_saker.sql`, `supabase/tests/saker.test.sql`, `src/lib/supabase/types.ts`

- [x] **T26. De elva toppkategorierna**
  - Krav: migrering som lägger in Platser, Natur, Tider, Händelser och ögonblick, Göranden och vanor, Känslor och tillstånd, Sinnesintryck, Mat och dryck, Ting, Människor och roller, Kultur med `toppkategori = true`, status `synlig` och slug enligt `slugify()`. `skapad_av` är tom.
  - Kontroll: pgTAP-test att alla elva finns och är toppkategorier.
  - Filer: `supabase/migrations/<tid>_toppkategorier.sql`, `supabase/tests/saker.test.sql`

- [x] **T27. Saker i kontrollrummet**
  - Krav: `/kontrollrum/saker` listar alla saker i svensk ordning med status. "Ny sak" med namn och beskrivning, slug skapas automatiskt. Redigera namn, beskrivning och status ("Dölj" sätter `dold`). Serverfunktioner anropar `requireAdmin()` först. Namnkrock ger "Det finns redan en sak som heter …". Länk från kontrollrummets startsida.
  - Kontroll: klicktester för skapa, ändra, dölja och namnkrock. `pnpm build` grönt.
  - Filer: `src/app/kontrollrum/saker/*`, `src/lib/saker/*`, `tests/unit/saker-validering.test.ts`, `tests/e2e/saker.spec.ts`

**→ Kontrollpunkt 6.** Öppna pull request för etapp 6, kör migreringarna mot staging (dry-run, klartecken, push) och stanna. Efter Antons klartecken: samma sak skarpt, sedan merge.

## Etapp 7: alias och taggar

- [x] **T28. Tabellen `alias` och namnkrocksregeln** *(föreslå `/model opus`)*
  - Krav: migrering för `alias` med RLS och grants. Unikt index på `lower(trim(namn))`. Trigger på både `saker` och `alias` som stoppar ett namn som redan finns i den andra tabellen, med ett tydligt felmeddelande. Besökare ser alias till synliga saker. pgTAP först.
  - Kontroll: `pnpm db:test` grönt med test för alias mot sak, sak mot alias, olika skiftläge, läsning per roll och att alias försvinner med sin sak.
  - Filer: `supabase/migrations/<tid>_alias.sql`, `supabase/tests/alias.test.sql`, `src/lib/supabase/types.ts`

- [x] **T29. Tabellerna `taggar` och `sak_taggar`**
  - Krav: migrering för båda med RLS och grants enligt specen. Unikt på taggens namn och slug, unikt par i `sak_taggar`. `satt_av` sätts till `auth.uid()` som standard. pgTAP först.
  - Kontroll: `pnpm db:test` grönt med test för läsning och skrivning per roll och dubbletter.
  - Filer: `supabase/migrations/<tid>_taggar.sql`, `supabase/tests/taggar.test.sql`, `src/lib/supabase/types.ts`

- [ ] **T30. Alias och taggar i kontrollrummet**
  - Krav: på `/kontrollrum/saker/[id]`: lägg till och ta bort alias, välj befintlig tagg eller skapa ny, ta bort tagg från saken. Krock ger ett svenskt felmeddelande.
  - Kontroll: klicktester för alias, krock och taggar.
  - Filer: `src/app/kontrollrum/saker/[id]/*`, `src/lib/saker/*`, `tests/e2e/saker.spec.ts`

**→ Kontrollpunkt 7.** Öppna pull request för etapp 7, kör migreringarna mot staging och stanna. Efter Antons klartecken: samma sak skarpt, sedan merge. Föreslå `/model opusplan` igen.

## Etapp 8: trädet

- [ ] **T31. Tabellen `sak_relationer` och trädreglerna** *(föreslå `/model opus`)*
  - Krav: migrering med enum för typ och status, tabellen, RLS och grants. Regler: unikt par, ingen sak är sin egen förälder, cykelspärr (trigger med rekursiv fråga), högst en primär (unikt delindex), minst en primär (trigger som kontrolleras i slutet av transaktionen), toppkategori får ingen förälder. Besökare ser bara `godkand` där båda sakerna är synliga. pgTAP först, ett test per regel.
  - Kontroll: `pnpm db:test` grönt.
  - Filer: `supabase/migrations/<tid>_sak_relationer.sql`, `supabase/tests/tradet.test.sql`, `src/lib/supabase/types.ts`

- [ ] **T32. Funktioner för trädet** *(föreslå `/model opus`)*
  - Krav: `koppla_foralder()`, `byt_primar_foralder()` (bara admin, säker `search_path`) och `brodsmulor()` (`security invoker`). `grant execute` uttryckligen. pgTAP först.
  - Kontroll: `pnpm db:test` grönt med test för första föräldern blir primär, byte av primär, icke-admin nekas, brödsmulor genom flera nivåer och att en dold förälder inte syns för besökare.
  - Filer: `supabase/migrations/<tid>_tradfunktioner.sql`, `supabase/tests/tradet.test.sql`, `src/lib/supabase/types.ts`

- [ ] **T33. Trädet i kontrollrummet**
  - Krav: på `/kontrollrum/saker/[id]`: brödsmulor överst, lista över föräldrar (primär markerad) och barn, lägg till förälder (sök bland saker), välj typ, byt primär, ta bort koppling. Fel från databasen (cykel, toppkategori) visas på svenska.
  - Kontroll: klicktest för exemplet i specens "Klart när" och för en cykel som stoppas.
  - Filer: `src/app/kontrollrum/saker/[id]/*`, `src/lib/saker/*`, `tests/e2e/saker.spec.ts`

- [ ] **T34. Ut skarpt** *(fråga först)*
  - Krav: migreringarna mot staging, Anton provar förhandsadressen. Sedan `db push --remote --dry-run` mot skarpt, Antons klartecken, push, merge. Anton gör testet i specens "Klart när" skarpt. Uppdatera `SPEC.md` (sakregister: klar) och `README.md`.
  - Kontroll: Anton ser brödsmulorna Tider › Måndag › Första måndagen på året skarpt.
  - Filer: `SPEC.md`, `README.md`

**→ Kontrollpunkt 8: sakregister klart.** Stanna. Nästa steg är specarna för omdomen och sok.
