# Recensera allt: karta

Sajten byggs i delar som kan byggas och testas var för sig. Varje del får en egen spec i `specs/` innan någon kod skrivs.

## Steg 1: Antons egen sajt

Bara Anton använder sajten. Han lägger in saker, skriver omdömen och sköter trädet från kontrollrummet.

| Del | Ansvar | Bygger på | Spec | Status |
|---|---|---|---|---|
| grund | Repo, Next.js, Supabase, admin-inloggning, publicering | – | `specs/grund.md` | Klar |
| sakregister | Saker, trädet, alias, taggar | grund | `specs/sakregister.md` | Klar |
| omdomen | Omdömen, profiler, snitt, viktat betyg, saksiffror | sakregister | `specs/omdomen.md` | Spec skriven |
| sok | Fulltext på svenska, stavning, betydelsesök | sakregister | – | Väntar |
| bladdra | Saksidor, kategorisidor, topplistor, enkel startsida | omdomen, sok | – | Väntar |
| kontrollrum | Förslag, logg, trädverktyg, dagens sak | sakregister, omdomen | – | Väntar |
| ai-ordning | Claude föreslår kategorier, hittar dubbletter, modererar | sakregister, kontrollrum | – | Väntar |

**Byggordning:** grund → sakregister → omdomen och sok → bladdra → kontrollrum → ai-ordning.

**Testdatabas (beslutat 8 december 2026):** förhandsadresserna på Vercel får ett eget staging-projekt i Supabase. Nya migreringar körs där först och mot den skarpa databasen före merge, efter Antons klartecken. Rutinen står i `specs/sakregister.md` och sätts upp i etapp 5.

## Steg 2 och 3

Läggs till i kartan när steg 1 är klart.

- **Steg 2, första gästerna:** konton för andra, reaktioner, läsningar (läs först, tyck sen), anmälningar, bilder och bildröstning.
- **Steg 3, communityn:** profiler med egen stil i tre lager, gästböcker, följa, märken, duellen och veckans recension.

## Underlag

- `docs/kravspec.md`: idén, sidorna, reglerna och känslan.
- `docs/datamodell.md`: alla 24 tabeller, regler i databasen och beräkningar. Gäller före kravspecen vid krock.
- Wireframes (mobil och desktop) finns som designartefakt hos Anton. Fråga honom om du behöver se en skärm.
