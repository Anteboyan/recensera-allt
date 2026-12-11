# Spec: omdomen

Del 3 av 7 i steg 1. Godkänd av Anton 9 december 2026. Kartan finns i `SPEC.md`. Bygger på `specs/grund.md` och `specs/sakregister.md`.

## Beslut

- **Byggs för alla användare (beslutat 9 december 2026).** Tabeller och regler gäller varje inloggad person och deras egna rader, inte bara Anton. Registreringen är fortfarande avstängd, så i steg 1 är det bara Anton som kommer in. Inget behöver byggas om när andra släpps in i steg 2.
- **Skrivplats (beslutat 9 december 2026):** så enkel som möjligt. En ruta "Ditt omdöme" på sakens sida i kontrollrummet och en lista "Mina omdömen". Formuläret är tillfälligt. Den riktiga skrivsidan efter skisserna byggs senare som publik sida.
- **Saksiffror (beslutat 9 december 2026):** grundsiffrorna nu: antal, snitt, viktat och spridning. Rang (till exempel topp 1 %), plats i kategori och trendande byggs med topplistorna i `bladdra`.
- **Svar (beslutat 9 december 2026):** `svar_till` och dess regler byggs nu i databasen och testas med påhittade användare. Inget gränssnitt för svar i steg 1, eftersom Anton inte kan svara sig själv.
- **Profiler byggs här.** Det besvarar öppen fråga 2 i `specs/sakregister.md`.
- **Inget raderas.** Omdömen döljs med status `dold`. Att radera ett konto helt hör till steg 2.
- **Sammanslagning av saker** specas i `kontrollrum`. Där måste krocken lösas om samma person har recenserat båda sakerna, eftersom det bara får finnas ett omdöme per person och sak.

## Ord

- **Omdöme:** det en person skriver om en sak: betyg 1–5 och en text på minst 140 tecken. Med rubrik blir det en hel recension. Båda sparas i `recensioner`.
- **Svar:** ett omdöme som svarar på någon annans omdöme om samma sak. Det är personens enda omdöme av saken.
- **Reaktioner** ("Fint skrivet", "Känner igen mig") är det man gör på någon annans recension. De hör till steg 2 och ingår inte här.

## Antaganden att bekräfta

Det här har jag utgått från. Rätta det som är fel innan etapp 9 byggs.

1. **Kolumnnamn utan å, ä och ö,** som i sakregister: `andrad`, senare `rang_bast`.
2. **`profiler.id` är samma som `auth.users.id`** (`on delete cascade`). Profilen skapas av personen själv, i steg 1 på sidan "Min profil" i kontrollrummet. Ingen trigger på `auth.users`.
3. **Profilen har bara `smeknamn` i steg 1:** 2–30 tecken efter trim, unikt utan hänsyn till stora och små bokstäver. Övriga fält i datamodellen (presentation, låt, nivå, gästbok, senast inne, län) läggs till som nya kolumner i steg 2 och 3.
4. **`recensioner.status`** får samma värden som saker: `synlig`, `granskas`, `dold`, standard `synlig`. Datamodellen anger inga värden.
5. **Textlängd räknas efter trim:** minst 140 tecken, högst 10 000. Taket är mitt eget förslag och står inte i underlaget. Visar statistiken senare att många slår i taket, ses det över (se Öppna frågor). En rubrik som finns får inte vara tom och får vara högst 120 tecken, också mitt eget förslag.
6. **`andrad`** är tom när omdömet skapas och sätts av en trigger när betyg, rubrik eller text faktiskt ändras (bekräftat 9 december 2026). Ett statusbyte räknas inte. Ingen historik över ändringar sparas.
7. **Sajtens snitt *m*** i formeln för viktat betyg är medelvärdet av alla synliga betyg, per omdöme och inte per sak. *C* = 10, enligt datamodellen.
8. **Bara synliga omdömen räknas** in i saksiffrorna, även för saker som är dolda. Siffrorna för en dold sak finns kvar men syns inte publikt. Spridning är standardavvikelsen och är tom när antalet är under 2.
9. **Trösklarna för vad som visas** (snitt från 5 omdömen och så vidare) hör till de publika sidorna i `bladdra`. Databasen räknar alltid, och kontrollrummet visar råa siffror.

## Krockar mellan kravspecen och datamodellen

Datamodellen gäller. Det här har specen följt:

| Kravspecen | Datamodellen (gäller) |
|---|---|
| Betyg och recension som två byggstenar | En tabell, `recensioner`. Rubriken skiljer en hel recension från ett betyg med text |
| "Viktat betyg" visas på saken | Det viktade betyget visas aldrig som siffra, det används bara för att sortera |
| Reaktioner hör till recensionen | Reaktioner är en egen tabell i steg 2 |
| "Den går att uppdatera" | Samma, plus kolumnen `andrad` |
| Inget sagt om radering | Inget raderas direkt. Radera konto tar bort omdömen helt, men det hör till steg 2 |

## Mål

Anton kan i kontrollrummet sätta sitt smeknamn och skriva, ändra och dölja omdömen om sina saker. Databasen håller reglerna (betyg 1–5, minst 140 tecken, ett omdöme per person och sak, svarsreglerna) och räknar fram saksiffrorna, så att de gäller även om koden gör fel och fungerar lika när fler skriver.

**Klart när** Anton skarpt sätter sitt smeknamn, skriver ett omdöme om Måndag med betyg 2 och minst 140 tecken text, ändrar betyget till 3, ser omdömet i "Mina omdömen" och ser saksiffrorna antal 1 och snitt 3,0 på sakens sida. En text under 140 tecken stoppas med ett meddelande på svenska. En anonym fråga mot API:t ser omdömet och siffrorna för Måndag, men inget för en dold sak eller ett dolt omdöme.

## Kommandon

Samma som i grund och sakregister. Migreringar körs enligt rutinen i `README.md` under "Staging och migreringar".

## Mappstruktur

Nytt i den här delen:

```
src/
├── app/kontrollrum/
│   ├── profil/page.tsx           # Min profil: smeknamn
│   ├── omdomen/page.tsx          # Mina omdömen
│   └── saker/[id]/
│       └── omdome-formular.tsx   # Ditt omdöme och saksiffror
├── lib/
│   ├── profiler/                 # serverfunktioner och validering
│   └── omdomen/                  # serverfunktioner, validering, felöversättning, formatering
supabase/
├── migrations/                   # profiler, recensioner, svar, saksiffror
└── tests/                        # profiler.test.sql, recensioner.test.sql, saksiffror.test.sql
tests/
├── unit/omdome-validering.test.ts
└── e2e/omdomen.spec.ts
```

## Databas i den här delen

**Ingår nu:** `profiler`, `recensioner`, `saksiffror`.

**Väntar:** `förslag`, `logg` och `dagens_sak` (kontrollrum). Steg 2 och 3 rörs inte.

Varje tabell har `skapad timestamptz default now()`. `recensioner` har `id uuid` (primärnyckel, `gen_random_uuid()`). `profiler` och `saksiffror` har en annan primärnyckel, se tabellen.

| Tabell | Kolumner | Regler i databasen |
|---|---|---|
| `profiler` | `id` (primärnyckel) → `auth.users` (`on delete cascade`), `smeknamn` | Unikt smeknamn (skiftlägesokänsligt, utan kantmellanslag), 2–30 tecken efter trim |
| `recensioner` | `sak_id` → `saker`, `profil_id` → `profiler` (`on delete cascade`), `betyg smallint`, `rubrik` (frivillig), `text`, `svar_till` → `recensioner` (`on delete set null`), `status` (`synlig`, `granskas`, `dold`, standard `synlig`), `andrad timestamptz` | Betyg 1–5. Text 140–10 000 tecken efter trim. Rubrik inte tom, högst 120 tecken. Unikt par (`sak_id`, `profil_id`). `profil_id` sätts till `auth.uid()` som standard |
| `saksiffror` | `sak_id` (primärnyckel) → `saker`, `antal integer`, `snitt numeric`, `viktat numeric`, `spridning numeric`, `uppdaterad timestamptz` | Skrivs bara av funktionen `rakna_om_saksiffror()` |

Status blir en egen enum-typ, `recension_status`.

**Svarsreglerna** (en trigger på `recensioner`): ett svar och recensionen det svarar på måste gälla samma sak, och man kan inte svara på sitt eget omdöme. Att man bara kan svara en gång följer av regeln "ett omdöme per person och sak". Byggs i en egen migrering efter `recensioner`.

- **Bara synliga omdömen kan få svar (beslutat 9 december 2026).** Ett omdöme som är dolt eller granskas går inte att svara på. Ett svar som redan finns ligger kvar om omdömet det svarar på döljs senare.
- **`svar_till` sätts bara när omdömet skrivs (beslutat 9 december 2026).** Kolumnen ingår i insert men inte i kolumnspärren för update, så ett omdöme kan inte göras om till ett svar efteråt.
- Triggern kör med `security definer` och tom `search_path`, så att den ser omdömet det svaras på även när säkerhetsreglerna döljer det för den som svarar.

**`andrad`** sätts till `now()` av en trigger före update när betyg, rubrik eller text ändras.

**Saksiffror:**

```
snitt     = medelvärdet av sakens betyg
viktat    = (C · m + summan av sakens betyg) / (C + n)
spridning = standardavvikelsen av sakens betyg (tom när n < 2)
```

*n* är antalet omdömen om saken, *m* sajtens snitt och *C* = 10. Med m = 3 får en sak med sex femmor viktat 3,75 (exemplet i datamodellen).

- `rakna_om_saksiffror()` räknar om hela tabellen: lägger till och uppdaterar rader och tar bort rader för saker som inte längre har några omdömen. Hela tabellen räknas om eftersom *m* ändras med varje omdöme och då påverkar alla sakers viktade betyg.
- Den körs av en trigger efter insert, update av betyg eller status, och delete på `recensioner`, en gång per sats (`for each statement`). Triggern anropar den via en liten triggerfunktion, `recensioner_rakna_om()`, eftersom en triggerfunktion inte kan anropas som en vanlig funktion (beslutat 9 december 2026).
- `security definer` med tom `search_path` och fullt kvalificerade namn, som `is_admin()`. `execute` ges inte till `anon` eller `authenticated`, varken på omräkningen eller triggerfunktionen.
- Omräkningen låser `saksiffror` först, så att två omdömen som sparas samtidigt inte skriver över varandra med gamla siffror (beslutat 9 december 2026).
- Spridning är urvalets standardavvikelse (`stddev_samp`), som är tom av sig själv när *n* < 2 (beslutat 9 december 2026).
- Lagrade tal avrundas inte. Avrundning till en decimal görs när siffran visas.

## Säkerhetsregler (RLS)

Alla tabeller får RLS och uttryckliga `grant` i samma migrering som skapar dem. `is_admin()` skrivs som `(select public.is_admin())` och `auth.uid()` som `(select auth.uid())`.

| Tabell | Läsa (besökare) | Läsa (inloggad) | Skriva |
|---|---|---|---|
| `profiler` | allt | allt | Inloggad: insert och update av egen rad (`id = auth.uid()`). **Ingen får radera** |
| `recensioner` | `status = 'synlig'` och saken synlig | samma, plus egna omdömen. Admin: allt | Inloggad: insert av egen (`profil_id = auth.uid()`). Update av egen, eller av admin. **Ingen får radera** |
| `saksiffror` | saken synlig | samma. Admin: allt | **Ingen grant.** Bara funktionen skriver |

**Kolumnspärr (beslutat 9 december 2026):** update ges bara på de kolumner som får ändras: `grant update (smeknamn)` på `profiler` och `grant update (betyg, rubrik, text, status)` på `recensioner`. Ingen kan flytta ett omdöme till en annan sak eller en annan person.

Profilen innehåller bara smeknamnet, som är publikt enligt datamodellen. E-posten ligger kvar i inloggningssystemet.

## Kodstil

Som i sakregister. Serverfunktioner anropar `requireAdmin()` först i kontrollrummet, även om reglerna i databasen gäller alla. Servicenyckeln används aldrig i `src/`.

```ts
// src/lib/omdomen/format.ts
const SNITT = new Intl.NumberFormat("sv-SE", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatSnitt(snitt: number): string {
  return SNITT.format(snitt); // 3 blir "3,0"
}
```

Fel från databasen översätts till svenska: "Texten behöver vara minst 140 tecken.", "Du har redan skrivit ett omdöme om Måndag."

Teckenräknaren i formuläret visar hur många tecken som saknas, till exempel "23 tecken kvar till 140". Inga uppmaningar att nöja sig med lite.

## Teststrategi

| Nivå | Vad |
|---|---|
| Databas (pgTAP) | `profiler`: alla läser, man skriver bara sin egen rad, smeknamnskrock oavsett skiftläge, längd. `recensioner`: läsning per roll (besökare, annan inloggad, ägare, admin), dolt omdöme och omdöme om dold sak syns inte publikt, insert bara som sig själv, ingen kan radera, betyg 0 och 6 stoppas, text på 139 tecken stoppas och 140 går igenom, två omdömen om samma sak stoppas, `andrad` sätts. Svar: på en annan sak stoppas, på sig själv stoppas, giltigt svar går igenom. `saksiffror`: siffror efter insert, update och dölj, raden försvinner när sista omdömet döljs, sex femmor med m = 3 ger 3,75, ingen kan skriva direkt, besökare ser inte siffror för dold sak |
| Enhet (Vitest) | Validering av omdömesformuläret och smeknamn. Översättning av databasfel till svenska. `formatSnitt()` |
| Klick (Playwright) | Sätta smeknamn, skriva, ändra och dölja ett omdöme, för kort text, länk till "Min profil" när profil saknas, listan "Mina omdömen" och saksiffrorna på sakens sida |

## Gränser

Samma som i grund, sakregister och `CLAUDE.md`. Dessutom:

**Gör alltid**
- Skriv pgTAP-testet för en regel innan regeln.
- Testa reglerna med minst två påhittade användare, inte bara med admin.
- Generera om typerna (`pnpm db:types`) efter varje migrering och committa dem.

**Fråga först**
- Varje `db push` mot staging eller skarpt.
- Fler fält i `profiler` än smeknamn.
- Att lägga in visningströsklar eller rang i databasen.

**Gör aldrig**
- Låt AI skriva eller föreslå omdömen, rubriker eller annan text.
- Ge någon rätt att radera omdömen eller att skriva direkt i `saksiffror`.
- Visa det viktade betyget som en siffra.

## Klart när

- [ ] De tre tabellerna finns med RLS, och pgTAP-testerna för dem passerar.
- [ ] Svarsreglerna finns i databasen och är testade med påhittade användare.
- [ ] Anton kan i kontrollrummet sätta sitt smeknamn och skriva, ändra och dölja omdömen.
- [ ] Sakens sida i kontrollrummet visar antal, snitt (med en decimal) och spridning.
- [ ] Klicktesterna för omdömen passerar.
- [ ] Migreringarna är körda i staging och skarpt, och `SPEC.md` visar omdomen som klar.

## Det här gör du själv

1. Ge klartecken före varje `db push` mot staging och skarpt.
2. Välj ditt smeknamn när "Min profil" finns. Det syns publikt när `bladdra` byggs.

## Öppna frågor

1. **Status på eget omdöme.** Reglerna låter i dag en person ändra status på sitt eget omdöme. När andra släpps in skulle någon kunna ta fram ett omdöme som admin har dolt. Det stängs när modereringen byggs i steg 2.
2. **Prestanda.** Hela `saksiffror` räknas om vid varje omdöme. Det går snabbt i steg 1. När det blir många saker räknas bara den ändrade saken om direkt, och *m* uppdateras med ett schemalagt jobb.
3. **Rang, plats i kategori och trendande** specas i `bladdra`. Trendande kräver ett jobb som körs varje timme (`pg_cron` eller liknande), vilket inte är kontrollerat i Supabase än.
4. **Sammanslagning** av saker med omdömen från samma person specas i `kontrollrum`.
5. **Taket på 10 000 tecken (tillagt 9 december 2026).** Om statistiken visar att många slår i taket ska det ses över. Anton vill bygga en egen motor för detaljerad beteendestatistik. Den har ingen plats i kartan än och specas som en egen del. Till dess räcker det att kunna se hur långa texterna är, vilket redan går att fråga fram ur `recensioner`.
