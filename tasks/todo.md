# Att göra: omdomen

Ta en uppgift i taget, uppifrån. Bocka av först när kontrollen är grön. Stanna vid varje kontrollpunkt. Tidigare uppgifter (T1–T34) ligger i `tasks/arkiv/`.

## Etapp 9: profiler och omdömen

- [ ] **T35. Tabellen `profiler`**
  - Krav: migrering med tabellen enligt specen (`id` → `auth.users`, `smeknamn`, `skapad`). Unikt index på `lower(trim(smeknamn))`, längd 2–30 efter trim. RLS och grants i samma fil: `select` till `anon` och `authenticated`, `insert` och `update (smeknamn)` till `authenticated` med regeln `id = auth.uid()`, ingen `delete`. Lokal `seed.sql` får en profil för den lokala admin och för gästen, och en ny lokal admin utan profil (för klicktestet "saknad profil"). `pnpm db:types` efteråt. pgTAP först.
  - Kontroll: `pnpm db:test` grönt med test för läsning per roll, att man bara kan skriva sin egen rad, att `id` inte går att ändra, smeknamnskrock oavsett skiftläge, för kort och för långt smeknamn och att ingen kan radera.
  - Filer: `supabase/migrations/<tid>_profiler.sql`, `supabase/tests/profiler.test.sql`, `supabase/seed.sql`, `src/lib/supabase/types.ts`

- [ ] **T36. Min profil i kontrollrummet**
  - Krav: `/kontrollrum/profil` visar smeknamnet eller ett tomt fält. Spara skapar profilen första gången och ändrar den sedan. Serverfunktionen anropar `requireAdmin()` först. Krock ger "Smeknamnet är redan taget." Länk från kontrollrummets startsida.
  - Kontroll: enhetstest för validering av smeknamn, klicktest för att sätta och byta smeknamn.
  - Filer: `src/app/kontrollrum/profil/page.tsx`, `src/lib/profiler/*`, `tests/unit/profil-validering.test.ts`, `tests/e2e/omdomen.spec.ts`

- [ ] **T37. Tabellen `recensioner`** *(föreslå `/model opus`)*
  - Krav: migrering med enum `recension_status` och tabellen enligt specen, utan `svar_till` (den kommer i T39). Check-regler: betyg 1–5, text 140–10 000 tecken efter trim, rubrik inte tom och högst 120 tecken. Unikt par (`sak_id`, `profil_id`). `profil_id` sätts till `auth.uid()` som standard. Trigger som sätter `andrad` när betyg, rubrik eller text ändras (tom vid insert). RLS och grants enligt specen, update bara på `betyg`, `rubrik`, `text` och `status`, ingen `delete`. `pnpm db:types` efteråt. pgTAP först.
  - Kontroll: `pnpm db:test` grönt med test för läsning per roll (besökare, annan inloggad, ägare, admin), dolt omdöme och omdöme om dold sak, insert bara som sig själv, betyg 0 och 6, text 139 och 140 tecken, dubblett per sak, `andrad` (tom vid insert, orörd vid statusbyte), att `sak_id` och `profil_id` inte går att ändra och att ingen kan radera.
  - Filer: `supabase/migrations/<tid>_recensioner.sql`, `supabase/tests/recensioner.test.sql`, `src/lib/supabase/types.ts`

- [ ] **T38. Ditt omdöme på sakens sida**
  - Krav: på `/kontrollrum/saker/[id]` en ruta "Ditt omdöme" med betyg 1–5, rubrik (frivillig) och text med teckenräknare ("23 tecken kvar till 140"). Spara, ändra och "Dölj omdömet" (sätter `dold`), och "Visa igen" för ett dolt. Saknas profil visas en länk till "Min profil" i stället. Fel från databasen visas på svenska.
  - Kontroll: enhetstester för validering och felöversättning, klicktester för skriva, ändra, dölja, för kort text och saknad profil. `pnpm build` grönt.
  - Filer: `src/app/kontrollrum/saker/[id]/omdome-formular.tsx`, `src/app/kontrollrum/saker/[id]/page.tsx`, `src/lib/omdomen/*`, `tests/unit/omdome-validering.test.ts`, `tests/e2e/omdomen.spec.ts`

**→ Kontrollpunkt 9.** Öppna pull request för etapp 9, kör migreringarna mot staging (dry-run, klartecken, push) och stanna. Efter Antons klartecken: samma sak skarpt, sedan merge.

## Etapp 10: svar och saksiffror

- [ ] **T39. Svarsreglerna** *(föreslå `/model opus`)*
  - Krav: ny migrering som lägger till `svar_till` → `recensioner` (`on delete set null`) och en trigger som stoppar svar på en annan sak och svar på sitt eget omdöme, med tydliga felmeddelanden. Inget gränssnitt. `pnpm db:types` efteråt. pgTAP först.
  - Kontroll: `pnpm db:test` grönt med två påhittade användare: giltigt svar går igenom, svar på annan sak stoppas, svar på sig själv stoppas.
  - Filer: `supabase/migrations/<tid>_svar.sql`, `supabase/tests/recensioner.test.sql`, `src/lib/supabase/types.ts`

- [ ] **T40. Tabellen `saksiffror` och omräkningen** *(föreslå `/model opus`)*
  - Krav: migrering med tabellen, RLS (läsa när saken är synlig, admin allt) och bara `select`-grant. Funktionen `rakna_om_saksiffror()` med `security definer` och tom `search_path` räknar antal, snitt, viktat (C = 10, *m* = sajtens snitt) och spridning för synliga omdömen, och tar bort rader utan omdömen. Trigger per sats efter insert, update och delete på `recensioner`. Ingen `execute` till `anon` eller `authenticated`. Migreringen räknar också siffrorna för de omdömen som redan finns. pgTAP först.
  - Kontroll: `pnpm db:test` grönt med test för insert, update, dölj, sista omdömet dolt, sex femmor med m = 3 ger 3,75, ingen kan skriva direkt och att besökare inte ser siffror för en dold sak.
  - Filer: `supabase/migrations/<tid>_saksiffror.sql`, `supabase/tests/saksiffror.test.sql`, `src/lib/supabase/types.ts`

- [ ] **T41. Siffror och Mina omdömen i kontrollrummet**
  - Krav: sakens sida visar antal, snitt med en decimal (`formatSnitt()`) och spridning. Det viktade betyget visas inte. `/kontrollrum/omdomen` listar egna omdömen, nyast först, med sak, betyg, rubrik, status och svenskt datum. Länk från kontrollrummets startsida.
  - Kontroll: enhetstest för `formatSnitt()`, klicktest för siffror efter ändrat betyg och för listan.
  - Filer: `src/app/kontrollrum/omdomen/page.tsx`, `src/app/kontrollrum/saker/[id]/*`, `src/lib/omdomen/*`, `tests/unit/omdome-format.test.ts`, `tests/e2e/omdomen.spec.ts`

- [ ] **T42. Ut skarpt** *(fråga först)*
  - Krav: migreringarna mot staging, Anton provar förhandsadressen. Sedan `db push --remote --dry-run` mot skarpt, Antons klartecken, push och merge. Anton gör testet i specens "Klart när" skarpt. Uppdatera `SPEC.md` (omdomen: klar) och `README.md`.
  - Kontroll: Anton ser sitt omdöme om Måndag och siffrorna antal 1, snitt 3,0 skarpt.
  - Filer: `SPEC.md`, `README.md`

**→ Kontrollpunkt 10: omdomen klart.** Stanna. Nästa steg är specen för sok (med kategoriväljaren och sökförslag), om den inte redan är skriven.
