# Spec: sakregister

Del 2 av 7 i steg 1. Godkänd av Anton 8 december 2026. Kartan finns i `SPEC.md`. Bygger på `specs/grund.md`.

## Beslut

- **Testdatabas:** ett eget staging-projekt i Supabase. Förhandsadresserna på Vercel pekar dit. Se "Så provas migreringar".
- **Gränssnitt:** bara kontrollrummet. Publika saksidor och kategorisidor byggs i `bladdra`, sök i `sok`.
- **Huvudfacken:** de elva läggs in som toppkategorier via en migrering, med namnen ur kravspecen. De går att döpa om senare.
- **Logg:** tabellen `logg` väntar till `kontrollrum`. Saker raderas aldrig, de döljs.
- **Inloggning på förhandsadresser (beslutat 9 december 2026):** koden skickar med vilken adress inloggningslänken ska gå till, och mallen använder `{{ .RedirectTo }}` i stället för `{{ .SiteURL }}`. På en förhandsadress blir det grenens fasta adress (`VERCEL_BRANCH_URL`), skarpt den skarpa adressen och lokalt den adress man står på. Stagings lista över tillåtna omdirigeringar får jokertecknet `https://*-<team-slug>.vercel.app/**`. Den skarpa panelen behåller den gamla mallen tills den byts med ett eget klartecken.
- **Slugkrock (beslutat 9 december 2026):** ger två namn samma slug ("Ål" och "Al" blir `al`) provar koden `al-2`, `al-3` och så vidare.
- **Fast slug (beslutat 9 december 2026):** sluggen sätts när saken skapas och ändras inte när namnet byts. Om adresser ska kunna ändras, med omdirigering, avgörs i `bladdra`.
- **Check-regler för saker (beslutat 9 december 2026):** databasen stoppar ett namn som är tomt efter trim och en slug som inte matchar `^[a-z0-9]+(-[a-z0-9]+)*$`.
- **Taggar med små bokstäver (beslutat 9 december 2026):** taggens namn sparas med små bokstäver (svenska regler, Å blir å). Kontrollrummet gör om det innan det sparas. Fler beslut om namn och kategorier står i `docs/kravspec.md` under "Namn, kategorier och dubbletter".

## Antaganden att bekräfta

Det här har jag utgått från. Rätta det som är fel innan etapp 6 byggs.

1. **Kolumnnamn utan å, ä och ö:** `foralder_id`, `primar`, `godkand`. Datamodellen skriver `förälder_id`, men å, ä och ö i namn kräver citattecken i SQL och blir krångliga i de genererade typerna. Tabellnamnen är redan utan.
2. **`skapad_av` och `satt_av` pekar på `auth.users`.** När `profiler` byggs i `omdomen` får en profil samma id som användaren, så kopplingen håller.
3. **`toppkategori` är en ja/nej-flagga** som betyder "den här saken är ett huvudfack". Datamodellen anger ingen typ.
4. **Unika namn jämförs utan hänsyn till stora och små bokstäver och mellanslag i kanterna.** "Måndag" och "måndag " räknas som samma. Dolda saker räknas också, så att en dold sak inte kan få en tvilling.
5. **Slug skapas i koden** från namnet: små bokstäver, å och ä blir a, ö blir o, mellanslag blir bindestreck ("Första måndagen" blir `forsta-mandagen`). Slug är unik för hela sajten. Hur adressen ser ut (bara slug eller hela trädvägen) avgörs i `bladdra`.
6. **Max fyra nivåer** under en toppkategori är en regel för AI:n, inte för databasen. Den läggs inte in nu.

## Mål

Anton kan i kontrollrummet lägga in saker, ordna dem i ett träd med föräldrar och barn, ge dem alias och taggar och dölja dem. Databasen håller reglerna för trädet och namnen, så att de gäller även om koden gör fel.

**Klart när** Anton loggar in skarpt, skapar "Måndag" under toppkategorin Tider, lägger till barnet "Första måndagen på året", aliaset "Måndagar" och taggen "jobbigt", och ser brödsmulorna Tider › Måndag › Första måndagen på året i kontrollrummet. En anonym fråga mot API:t ser bara synliga saker.

## Kommandon

Samma som i grund. Nytt i den här delen är rutinen mot staging:

```
pnpm exec supabase link --project-ref <staging-ref>   # byt till staging
pnpm exec supabase db push --remote --dry-run         # visa vad som skulle köras
pnpm exec supabase db push --remote                   # kör, först efter Antons klartecken
```

Utan `--remote` körs `db push` mot den lokala databasen. `--include-seed` används aldrig mot staging eller skarpt.

## Mappstruktur

Nytt i den här delen:

```
src/
├── app/kontrollrum/saker/
│   ├── page.tsx              # lista alla saker
│   ├── ny/page.tsx           # ny sak
│   └── [id]/page.tsx         # redigera, alias, taggar, föräldrar, brödsmulor
├── lib/
│   ├── slug.ts               # slugify()
│   └── saker/                # serverfunktioner och validering
supabase/
├── migrations/               # en ny fil per tabell eller regel
└── tests/                    # en pgTAP-fil per tabell, plus tradet.test.sql
tests/
├── unit/slug.test.ts
└── e2e/saker.spec.ts
```

## Databas i den här delen

**Ingår nu:** `saker`, `sak_relationer`, `alias`, `taggar`, `sak_taggar`.

**Väntar:** `profiler`, `recensioner` och `saksiffror` (omdomen), `förslag`, `logg` och `dagens_sak` (kontrollrum). Steg 2 och 3 rörs inte.

Varje tabell har också `id uuid` (primärnyckel, `gen_random_uuid()`) och `skapad timestamptz default now()`.

| Tabell | Kolumner | Regler i databasen |
|---|---|---|
| `saker` | `namn`, `slug`, `beskrivning` (frivillig), `toppkategori boolean default false`, `status` (`synlig`, `granskas`, `dold`, standard `synlig`), `skapad_av` → `auth.users` (`on delete set null`) | Unikt namn (skiftlägesokänsligt, utan kantmellanslag), unik slug, namnet inte tomt, slug bara a–z, 0–9 och bindestreck, namnet får inte krocka med ett alias |
| `sak_relationer` | `foralder_id` → `saker`, `barn_id` → `saker`, `typ` (`variant`, `underart`), `primar boolean`, `status` (`godkand`, `foreslagen`, standard `godkand`) | Unikt par, ingen sak är sin egen förälder, inga cykler, exakt en primär förälder för varje sak som har föräldrar, en toppkategori har ingen förälder |
| `alias` | `sak_id` → `saker` (`on delete cascade`), `namn` | Unikt bland alias, får inte krocka med ett saknamn |
| `taggar` | `namn`, `slug` | Unikt namn (skiftlägesokänsligt) och unik slug |
| `sak_taggar` | `sak_id` → `saker`, `tagg_id` → `taggar` (båda `on delete cascade`), `satt_av` → `auth.users` (`on delete set null`) | Unikt par |

Status och typ blir egna enum-typer i Postgres.

**De elva toppkategorierna** läggs in av en migrering: Platser, Natur, Tider, Händelser och ögonblick, Göranden och vanor, Känslor och tillstånd, Sinnesintryck, Mat och dryck, Ting, Människor och roller, Kultur.

**Funktioner:**

- `koppla_foralder(barn uuid, foralder uuid, typ, primar boolean)`: lägger till en förälder. Första föräldern blir alltid primär. Bara admin.
- `byt_primar_foralder(barn uuid, foralder uuid)`: flyttar primärmärkningen. Kräver två ändringar i samma transaktion, vilket inte går med vanliga anrop från webbläsaren. Bara admin.
- `brodsmulor(sak uuid)`: kedjan av primära föräldrar upp till toppkategorin. Körs med anroparens rättigheter (`security invoker`), så att dolda saker inte läcker.
- Regeln "exakt en primär" delas i två: högst en primär via ett unikt delindex på `barn_id where primar`, och minst en primär via en trigger som kontrolleras först i slutet av transaktionen (`deferrable initially deferred`).
- Cykelspärren är en trigger som letar uppåt från den nya föräldern med en rekursiv fråga.
- Namnkrocken mellan `saker` och `alias` är en trigger på båda tabellerna.

## Säkerhetsregler (RLS)

Alla tabeller får RLS och uttryckliga `grant` i samma migrering som skapar dem. `is_admin()` skrivs som `(select public.is_admin())` i reglerna, så att den bara körs en gång per fråga.

| Tabell | Läsa (besökare och inloggad) | Läsa (admin) | Skriva |
|---|---|---|---|
| `saker` | `status = 'synlig'` | allt | Admin: insert, update. **Ingen får radera**, borttaget blir `dold` |
| `sak_relationer` | `status = 'godkand'` och båda sakerna synliga | allt | Admin: insert, update, delete |
| `alias` | sakens status är synlig | allt | Admin: insert, update, delete |
| `taggar` | allt | allt | Admin: insert, update, delete |
| `sak_taggar` | sakens status är synlig | allt | Admin: insert, delete |

En dold förälder gör att relationen inte syns publikt. Barnet syns ändå, men brödsmulorna slutar där.

## Så provas migreringar

Förhandsadresserna på Vercel delade tidigare den skarpa databasen. Från och med den här delen finns ett staging-projekt i Supabase som förhandsadresserna pekar på.

**Rutin för varje pull request med nya migreringar:**

1. Lokalt och i CI gröna. CI kör alla migreringar från noll.
2. `db push --remote --dry-run` mot staging. Anton ser listan och ger klartecken. Sedan riktig push. Anton provar förhandsadressen.
3. Före sammanslagning: samma sak mot den skarpa databasen, efter ett nytt klartecken. Sedan merge.
4. Migreringar ska vara **tilläggande**: nya tabeller, kolumner och regler, inget som tas bort eller döps om i samma steg. Då fungerar den skarpa sajtens gamla kod under minuterna mellan push och publicering.

**Varför staging** (och inte Supabase Branching eller att fortsätta som förut):

| Sätt | Fördelar | Nackdelar |
|---|---|---|
| Staging (valt) | Gratis så vitt jag vet, förhandsadresser blir användbara, även inloggning, den skarpa databasen rörs först efter test | Ett projekt till att sköta, gratisprojekt pausas efter en tids inaktivitet, staging kan behöva återställas ibland, migreringar körs för hand |
| Supabase Branching | Automatiskt, ren databas per pull request | Kräver betald plan och GitHub-koppling i Supabase, fler rörliga delar, inloggning per gren krånglig med Resend |
| Som förut | Inget nytt att sätta upp | Förhandsadresser går sönder för pull requests med nya tabeller, fel som bara syns i molnet upptäcks skarpt |

Gratisnivåns gränser (antal projekt, när ett projekt pausas) kan ha ändrats. Kontrollera i Supabase när staging skapas.

Automatisering med GitHub Actions kräver en databasnyckel på GitHub. Det väntar tills rutinen har körts några gånger.

## Kodstil

Som i grund. Serverfunktioner i kontrollrummet anropar `requireAdmin()` först och använder den vanliga serverklienten, så att RLS gäller. Servicenyckeln används aldrig i `src/`.

```ts
// src/lib/slug.ts
const ERSATT: Record<string, string> = { å: "a", ä: "a", ö: "o", é: "e" };

export function slugify(namn: string): string {
  return namn
    .trim()
    .toLowerCase()
    .replace(/[åäöé]/g, (tecken) => ERSATT[tecken])
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
```

Fel från databasen (till exempel namnkrock) översätts till svenska meddelanden i gränssnittet: "Det finns redan en sak som heter Måndag."

## Teststrategi

| Nivå | Vad |
|---|---|
| Databas (pgTAP) | Per tabell: besökare och inloggad icke-admin ser bara synligt och kan inte skriva. Admin kan skriva men inte radera saker. Namnkrockar: sak mot sak, alias mot sak, olika skiftläge. Trädet: egen förälder, cykel över tre led, två primära, ingen primär, förälder till toppkategori, byte av primär. `brodsmulor()` hoppar inte förbi dolda saker. De elva toppkategorierna finns. |
| Enhet (Vitest) | `slugify()` med svenska tecken. Validering av formulärfält. Översättning av databasfel till svenska. |
| Klick (Playwright) | Kontrollrummet: skapa sak, ändra, dölja, lägga till alias och tagg, koppla förälder, byta primär förälder och se brödsmulor. Felmeddelande på svenska vid namnkrock. |

## Gränser

Samma som i grund och `CLAUDE.md`. Dessutom:

**Gör alltid**
- Skriv pgTAP-testet för en regel innan regeln.
- Kör migreringar mot staging före skarpt, alltid med `--dry-run` först.
- Generera om typerna (`pnpm db:types`) efter varje migrering och committa dem.

**Fråga först**
- Varje `db push` mot staging eller skarpt.
- Ändringar i Supabase-panelen eller Vercel.
- Nya npm-paket, till exempel för validering. Enkel egen validering räcker.

**Gör aldrig**
- Ge någon rätt att radera saker.
- Låt förhandsadresserna peka på den skarpa databasen igen.

## Klart när

- [ ] Staging finns, förhandsadresserna pekar dit och Anton kan logga in på en förhandsadress.
- [ ] Rutinen för migreringar står i `README.md` och `CLAUDE.md`.
- [ ] De fem tabellerna finns med RLS, och pgTAP-testerna för dem passerar.
- [ ] De elva toppkategorierna finns lokalt, i staging och skarpt.
- [ ] Anton kan i kontrollrummet skapa, ändra och dölja saker, lägga till alias och taggar, koppla föräldrar, byta primär förälder och se brödsmulor.
- [ ] Klicktesterna för kontrollrummets saker passerar.
- [ ] Migreringarna är körda skarpt och `SPEC.md` visar sakregister som klar.

## Det här gör du själv först

1. Skapa staging-projektet i Supabase (etapp 5). Jag beskriver vilka inställningar som ska göras.
2. Kör `pnpm exec supabase login` om inloggningen har gått ut.

## Öppna frågor

1. **Adressformen för saker** (`/sak/mandag` eller `/tider/mandag`) avgörs i `bladdra`. Slug är unik för hela sajten oavsett.
2. **Vem bygger `profiler`?** Kartan säger det inte. Förslag: `omdomen`, eftersom recensioner behöver en profil.
3. **Föreslagna relationer** (status `foreslagen`) räknas i dag med i cykelspärren och i reglerna för primär förälder, och en föreslagen relation kan vara primär. Inget skapar sådana relationer än. Hur en föreslagen primär förälder ska fungera avgörs i `kontrollrum` eller `ai-ordning`.
