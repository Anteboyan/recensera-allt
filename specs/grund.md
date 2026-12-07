# Spec: grund

Del 1 av 7 i steg 1. Godkänd av Anton 7 december 2026. Kartan finns i `SPEC.md`.

## Antaganden att bekräfta

Det här har jag utgått från. Rätta det som är fel innan något byggs.

1. **Next.js med App Router och TypeScript i strikt läge.** Exakt version väljs när repot skapas (senaste stabila då). Jag anger ingen versionssiffra här eftersom den kan ha ändrats.
2. **Supabase i molnet** för databas, inloggning och bildlagring, med en region i EU. Stockholm om den finns för ditt konto, annars Frankfurt. Kontrollera i Supabase när projektet skapas.
3. **Vercel** för publicering. Varje pull request får en förhandsversion, `main` går ut skarpt.
4. **Lokal utveckling med Supabase CLI** (kräver Docker). Alla databasändringar görs som migreringar i repot, aldrig för hand i Supabase-panelen.
5. **I steg 1 är du ensam användare.** Inloggning med e-postlänk (magic link). Bara din e-post släpps in. Vanlig registrering är avstängd.
6. **Svenska överallt** i gränssnittet: `lang="sv"`, svensk sortering och svenska datum.
7. **pnpm** som pakethanterare och **GitHub Actions** för automatiska kontroller.
8. **Ingen färdig komponentbiblioteksstil än.** Utseendet bestäms senare (MD3 möter tidigt 2000-tal). Grunden får bara CSS-variabler för färg, typsnitt och avstånd så att formgivningen kan läggas på utan omskrivning.

## Mål

Bygga ett tomt men riktigt skal som allt annat byggs ovanpå: ett repo som startar lokalt, har en databas med säkerhetsregler påslagna från första tabellen, låter dig logga in som admin och publiceras automatiskt. Ingen funktion för saker eller omdömen ingår här.

**Klart när** du kan öppna sajtens adress, se en svensk startsida med texten "Allt", logga in på `/kontrollrum` med din e-post och bli utkastad om du försöker med en annan.

## Teknik

| Del | Val |
|---|---|
| Ramverk | Next.js (App Router), React, TypeScript strict |
| Databas och inloggning | Supabase: Postgres, Auth (magic link), Storage senare |
| Publicering | Vercel, kopplat till GitHub |
| Tester | Vitest (enhetstester), Playwright (klicktester i webbläsare), pgTAP via `supabase test db` (databasregler) |
| Kodkvalitet | ESLint, Prettier, `tsc --noEmit` |
| Kontroller | GitHub Actions på varje push och pull request |

## Kommandon

```
pnpm install            # installera
pnpm dev                # starta lokalt på localhost:3000
pnpm lint               # ESLint
pnpm typecheck          # tsc --noEmit
pnpm test               # Vitest
pnpm test:e2e           # Playwright
pnpm db:start           # supabase start (lokal databas)
pnpm db:reset           # kör om alla migreringar och seed lokalt
pnpm db:test            # supabase test db (pgTAP)
pnpm db:types           # generera TypeScript-typer från databasen
pnpm check              # lint + typecheck + test + db:test, körs före varje commit
```

## Mappstruktur

```
/
├── CLAUDE.md                 # arbetssätt för Claude Code
├── SPEC.md                   # kartan och länkar till delspecarna
├── specs/
│   └── grund.md              # den här filen
├── tasks/
│   ├── plan.md
│   └── todo.md
├── src/
│   ├── app/
│   │   ├── layout.tsx        # lang="sv", grundstil
│   │   ├── page.tsx          # startsida "Allt"
│   │   └── kontrollrum/
│   │       ├── logga-in/page.tsx
│   │       └── page.tsx      # skyddad, bara admin
│   ├── lib/
│   │   ├── supabase/         # klienter för server och webbläsare
│   │   └── auth.ts           # isAdmin() m.m.
│   └── styles/
│       └── tokens.css        # CSS-variabler
├── supabase/
│   ├── migrations/           # en fil per ändring, aldrig redigera gamla
│   ├── tests/                # pgTAP-tester
│   └── seed.sql
├── tests/
│   ├── unit/
│   └── e2e/
└── .env.example              # alla nycklar som behövs, utan värden
```

## Databas i den här delen

Bara det som behövs för inloggning som admin. Övriga 11 tabeller i steg 1 kommer i sakregister och omdomen.

- `admins (user_id uuid primärnyckel → auth.users, skapad timestamptz)`
- Row Level Security påslaget. Ingen kan läsa eller skriva i `admins` via API:t, bara via servern med servicenyckel eller via funktionen `is_admin()`.
- Funktionen `is_admin()` returnerar sant om inloggad användare finns i `admins`. Den används av alla senare regler.
- Din rad läggs in via `seed.sql` lokalt och via ett engångsskript mot produktion (inte i en migrering, eftersom din e-post inte ska ligga i repot). Skriptet skapar också ditt konto, eftersom registrering är avstängd och inloggningen inte kan skapa konton. Det körs före första inloggningen.
- Inloggning görs skarpt och lokalt. Förhandsadresserna på Vercel delar den skarpa databasen och används bara för de publika sidorna.

## Kodstil

Kort exempel på hur koden ska se ut:

```ts
// src/lib/auth.ts
import { createServerClient } from "@/lib/supabase/server";

export async function isAdmin(): Promise<boolean> {
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("is_admin");
  if (error) throw new Error(`Kunde inte kontrollera admin: ${error.message}`);
  return data === true;
}
```

- Variabel- och funktionsnamn på engelska, allt användaren ser på svenska.
- Serverkomponenter som standard. Klientkomponenter bara när något kräver det.
- Inga hemliga nycklar i kod som når webbläsaren.
- Små filer, en sak per fil.

## Teststrategi

| Nivå | Vad | Exempel i grund |
|---|---|---|
| Databas (pgTAP) | Säkerhetsregler | Anonym användare kan inte läsa `admins`. `is_admin()` är falskt för icke-admin. |
| Enhet (Vitest) | Ren logik | Hjälpfunktioner för svenska datum. |
| Klick (Playwright) | Flöden | Startsidan visar "Allt". `/kontrollrum` skickar ej inloggad till `/kontrollrum/logga-in`. |

Varje uppgift i `tasks/todo.md` anger vilket test som bevisar att den är klar. Inget bockas av förrän `pnpm check` är grönt.

## Gränser

**Gör alltid**
- Kör `pnpm check` före varje commit.
- Skriv eller uppdatera test i samma uppgift som koden.
- Slå på Row Level Security på varje ny tabell, i samma migrering som skapar den.
- Ge behörigheter uttryckligen i samma migrering (`grant select ... to anon, authenticated` och så vidare). Supabase-projektet är inställt så att nya tabeller inte öppnas för API:t automatiskt, och så att RLS slås på automatiskt.
- Lägg varje databasändring som en ny migrering.
- Uppdatera `.env.example` när en ny nyckel behövs.
- Stanna vid varje kontrollpunkt i `tasks/plan.md` och visa vad som fungerar.

**Fråga först**
- Nya beroenden (npm-paket).
- Ändringar i databasschemat utöver det som står i specen.
- Allt som rör produktionsdatabasen eller Vercel-inställningar.
- Ändringar i en spec. Specen uppdateras först, sedan koden.
- Att ta bort eller hoppa över ett test.

**Gör aldrig**
- Lägga nycklar, lösenord eller e-postadresser i repot.
- Redigera en migrering som redan körts.
- Stänga av Row Level Security.
- Låta AI skriva text som visas som användartext (gäller hela projektet).
- Pusha direkt till `main` utan gröna kontroller.

## Klart när

- [ ] `pnpm dev` startar och startsidan visar "Allt" med `lang="sv"`.
- [ ] Lokal Supabase startar med `pnpm db:start`, och `pnpm db:reset` kör migreringar utan fel.
- [ ] Du kan logga in med e-postlänk på `/kontrollrum/logga-in` och ser `/kontrollrum`.
- [ ] En annan e-post kommer inte in på `/kontrollrum`.
- [ ] pgTAP-testerna för `admins` och `is_admin()` passerar.
- [ ] Playwright-testerna för startsida och skyddad sida passerar.
- [ ] GitHub Actions kör `pnpm check` och Playwright på varje pull request.
- [ ] En pull request ger en förhandsadress på Vercel, och `main` publiceras skarpt.
- [ ] `.env.example` listar alla nycklar som behövs.

## Det här gör du själv först

Claude Code kan inte skapa konton åt dig.

1. Konto på GitHub och ett tomt repo.
2. Konto på Supabase och ett projekt (välj EU-region).
3. Konto på Vercel, kopplat till GitHub-repot.
4. Docker installerat på datorn, för lokal Supabase.

## Öppna frågor

1. **Namn och domän.** Påverkar inte grunden, men adressen behövs innan något visas för andra.
2. **E-postavsändare.** Supabase inbyggda e-post har låg gräns för antal utskick, så vitt jag vet. För steg 1 med bara dig räcker den troligen. Inför steg 2 behövs en egen avsändare. Jag gissar här att något som Resend eller Postmark passar, men det avgör vi då.
3. **Stil.** Beslutat: ren CSS med variabler, ingen Tailwind.
4. **Node-version.** Den senaste LTS-versionen när repot skapas.

## Inställningar som redan är gjorda

- GitHub-repo: privat, tomt, skapat av Anton.
- Supabase-projekt: skapat i EU. Data API på. Automatisk API-åtkomst för nya tabeller av. Automatisk RLS för nya tabeller på. Ingen GitHub-koppling i Supabase (beslutas senare).
- Docker Desktop: installerat.
- Vercel: inte skapat än. Kopplas i etapp 4.
