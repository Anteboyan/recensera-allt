# Recensera allt

Recensera allt (arbetsnamn Allt) är en sajt där man kan recensera vad som helst, från städer och trädslag till känslor och veckodagar. Den byggs med Next.js och TypeScript.

## Förutsättningar

- Node 24 (versionen står i `.nvmrc`)
- pnpm, som aktiveras med corepack: `corepack enable`
- Docker Desktop igång, för den lokala databasen (Supabase)

## Kommandon

```
pnpm install     # installera beroenden
pnpm dev         # starta lokalt på localhost:3000
pnpm lint        # ESLint
pnpm typecheck   # TypeScript-kontroll
pnpm test        # enhetstester (Vitest)
pnpm test:e2e    # klicktester i webbläsare (Playwright)
pnpm check       # lint, typecheck, test och db:test i följd, körs före varje commit
pnpm format      # formatera koden med Prettier
pnpm db:start    # starta lokal Supabase (kräver Docker)
pnpm db:stop     # stoppa lokal Supabase
pnpm db:reset    # kör om alla migreringar och seed lokalt
pnpm db:test     # databastester (pgTAP)
pnpm db:types    # generera TypeScript-typer från databasen
```

Första gången du kör `pnpm test:e2e` behöver Playwright en webbläsare: `pnpm exec playwright install chromium`.

Klicktesten för inloggning kräver att lokal Supabase är igång (`pnpm db:start`). Inloggningsbreven hamnar i den lokala e-postlådan på http://127.0.0.1:54324. Ändringar i `supabase/config.jsonc` kräver `pnpm db:stop` och sedan `pnpm db:start`.

Lokala nycklar: kopiera `.env.example` till `.env.local` och fyll i värdena från `pnpm exec supabase status`. Lokala panelen (Studio) finns på http://127.0.0.1:54323.

## Skarpt

- Sajten ligger på https://recensera-allt.vercel.app och byggs om av Vercel när något slås ihop med `main`.
- Varje pull request får en förhandsadress från Vercel. Förhandsadresserna pratar med en egen testdatabas (staging, se nedan), så där går det att logga in och prova nya tabeller utan att röra den skarpa databasen.
- Varje push och pull request körs genom kontrollerna i GitHub Actions (`.github/workflows/ci.yml`), med lokal Supabase och utan hemligheter.
- Den skarpa databasen ligger i Supabase. Migreringar körs enligt rutinen nedan, alltid med `--dry-run` först.
- Vanlig registrering är avstängd. En ny admin läggs till med `node --env-file=.env.produktion.local scripts/lagg-till-admin.ts <e-post>` (mot staging: `.env.staging.local`). Filen innehåller `SUPABASE_URL` och `SUPABASE_SECRET_KEY` och raderas efteråt. Servicenyckeln får aldrig in i repot, i `src/` eller i Vercel.
- Inloggningslänken går till den adress man loggar in från: koden skickar med adressen och mallen använder `{{ .RedirectTo }}`. Den skarpa panelen i Supabase har fortfarande den äldre mallen med `{{ .SiteURL }}`, vilket fungerar skarpt. Byts den måste `https://recensera-allt.vercel.app/**` först läggas in under Authentication, URL Configuration i det skarpa projektet.
- Inloggningsbreven skickas via Resend (SMTP inställt i Supabase-panelen). Tills en egen domän finns är avsändaren `onboarding@resend.dev`, och breven når bara adressen som Resend-kontot är registrerat med.

## Staging och migreringar

| | Supabase-projekt | Används av |
|---|---|---|
| Skarpt | `Recensera allt` (`wzjyofrteerhldoeubjg`) | https://recensera-allt.vercel.app (Vercel, Production) |
| Staging | `recensera-allt-staging` (`lhxovclttyiopyvgnqcj`) | Förhandsadresserna (Vercel, Preview) |

I Vercel har `NEXT_PUBLIC_SUPABASE_URL` och `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` ett värde för Production (skarpt) och ett för Preview (staging), båda av typen Config. I Supabase-projektet för staging är Site URL grenadressen för etapp 5 och Redirect URLs `https://*-recensera-allt.vercel.app/**`.

**Länkat projekt:** Supabase CLI är normalt länkat mot **staging**. Kontrollera alltid före en push:

```
cat supabase/.temp/project-ref    # lhxovclttyiopyvgnqcj = staging, wzjyofrteerhldoeubjg = skarpt
```

**Rutin för varje pull request med nya migreringar:**

1. Lokalt och i CI gröna (`pnpm check`). CI kör alla migreringar från noll.
2. Staging: `pnpm exec supabase db push --remote --dry-run`. Anton ser listan och ger klartecken. Sedan `pnpm exec supabase db push --remote`. Anton provar förhandsadressen.
3. Skarpt, före sammanslagning: `pnpm exec supabase link --project-ref wzjyofrteerhldoeubjg`, samma dry-run, nytt klartecken från Anton, push. Länka sedan tillbaka till staging (`--project-ref lhxovclttyiopyvgnqcj`). Sedan merge.
4. Migreringar ska vara **tilläggande**: nya tabeller, kolumner och regler, inget som tas bort eller döps om i samma steg. Då fungerar den skarpa sajtens gamla kod under minuterna mellan push och publicering.

CLI:t kallar projektets huvudgren "production" i sina utskrifter, även för staging. Det är projektnamnet och ref-koden som visar vilket projekt det gäller.

**Staging pausas** efter en veckas inaktivitet (Supabases gratisnivå, kontrollerat 8 december 2026, högst två aktiva gratisprojekt). Då slutar förhandsadresserna fungera tills projektet väcks i Supabase.

**Om lokal Supabase inte startar** efter en `supabase link` och klagar på en Docker-bild som inte finns (till exempel `postgrest:v17.1`): CLI:t har sparat det länkade projektets versioner i `supabase/.temp/`. Flytta undan `supabase/.temp/rest-version` och kör `pnpm db:start` igen.
