# Recensera allt

Recensera allt (arbetsnamn Allt) är en sajt där man kan recensera vad som helst, från städer och trädslag till känslor och veckodagar. Den byggs med Next.js och TypeScript.

## Förutsättningar

- Node 24 (versionen står i `.nvmrc`)
- pnpm, som aktiveras med corepack: `corepack enable`

## Kommandon

```
pnpm install     # installera beroenden
pnpm dev         # starta lokalt på localhost:3000
pnpm lint        # ESLint
pnpm typecheck   # TypeScript-kontroll
pnpm test        # enhetstester (Vitest)
pnpm test:e2e    # klicktester i webbläsare (Playwright)
pnpm check       # lint, typecheck och test i följd, körs före varje commit
pnpm format      # formatera koden med Prettier
```

Första gången du kör `pnpm test:e2e` behöver Playwright en webbläsare: `pnpm exec playwright install chromium`.
