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
- Varje pull request får en förhandsadress från Vercel. Förhandsadresserna delar den skarpa databasen, så där loggar man inte in.
- Varje push och pull request körs genom kontrollerna i GitHub Actions (`.github/workflows/ci.yml`), med lokal Supabase och utan hemligheter.
- Den skarpa databasen ligger i Supabase. Migreringar körs med `pnpm exec supabase db push --remote` efter en `--dry-run`. Utan `--remote` körs kommandot mot den lokala databasen.
- Vanlig registrering är avstängd. En ny admin läggs till med `node --env-file=.env.produktion.local scripts/lagg-till-admin.ts <e-post>`. Filen innehåller `SUPABASE_URL` och `SUPABASE_SECRET_KEY` och raderas efteråt. Servicenyckeln får aldrig in i repot, i `src/` eller i Vercel.
- Inloggningsbreven skickas via Resend (SMTP inställt i Supabase-panelen). Tills en egen domän finns är avsändaren `onboarding@resend.dev`, och breven når bara adressen som Resend-kontot är registrerat med.
