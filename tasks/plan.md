# Plan: grund

Bygger `specs/grund.md` i fyra etapper. Varje etapp slutar med en kontrollpunkt där Claude Code stannar och Anton provar själv.

## Etapp 1: skelett lokalt

Ett Next.js-projekt som startar på datorn, med tester och kodkontroll på plats från början.

- Uppgifter: T1–T5
- Gren: `etapp-1-skelett`

**Kontrollpunkt 1:** Anton kör `pnpm dev`, öppnar `localhost:3000` och ser "Allt". `pnpm check` och `pnpm test:e2e` är gröna.

## Etapp 2: databasen

Lokal Supabase med första tabellen, säkerhetsregler och tester för dem.

- Uppgifter: T6–T10
- Gren: `etapp-2-databas`
- Kräver: Docker igång.

**Kontrollpunkt 2:** `pnpm db:start`, `pnpm db:reset` och `pnpm db:test` fungerar. Anton kan öppna den lokala Supabase-panelen och se tabellen `admins` med RLS påslaget.

## Etapp 3: inloggning

Anton loggar in med e-postlänk och kommer in i kontrollrummet. Andra kommer inte in.

- Uppgifter: T11–T14
- Gren: `etapp-3-inloggning`

**Kontrollpunkt 3:** Lokalt loggar Anton in på `/kontrollrum/logga-in`, hämtar länken i den lokala e-postlådan som Supabase CLI startar, och hamnar i `/kontrollrum`. En annan e-post skickas tillbaka.

## Etapp 4: ut på nätet

Automatiska kontroller på GitHub, den skarpa databasen och publicering på Vercel.

- Uppgifter: T15–T19
- Gren: `etapp-4-publicering`
- Kräver Antons händer: Vercel-konto, nycklar från Supabase, godkännande innan något körs mot produktion.

**Kontrollpunkt 4 (grund klar):** Anton öppnar sajtens skarpa adress på Vercel, ser "Allt" och kan logga in på `/kontrollrum` med sin e-post. En pull request visar gröna kontroller och får en förhandsadress som visar "Allt". Inloggning görs bara skarpt och lokalt, eftersom förhandsadresserna delar den skarpa databasen.

## Risker

| Risk | Vad vi gör |
|---|---|
| Versioner av Next.js och Supabase har ändrats sedan specen skrevs | Läs aktuell dokumentation innan T1, T6 och T13. Använd det som gäller nu, inte minnet. |
| Supabase inbyggda e-post har låg gräns | Räcker för Anton ensam. Ny avsändare beslutas inför steg 2. |
| Inloggning fungerar lokalt men inte skarpt | Site URL och e-postmallen i Supabase måste matcha den skarpa Vercel-adressen. Egen uppgift (T18). |
| Inloggningen kan inte skapa Antons konto (registrering avstängd) | Skriptet i T17 skapar användaren och gör den till admin före första inloggningen. |
| Förhandsversioner använder den skarpa databasen | Ingen inloggning på förhandsadresser. Separat testdatabas beslutas inför sakregister. |
