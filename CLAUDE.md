# CLAUDE.md

Det här är **Recensera allt** (arbetsnamn Allt): en sajt där man kan recensera vad som helst, från städer och trädslag till känslor och veckodagar. Ägare är Anton. Det är ett hobbyprojekt, men det byggs och lanseras som en riktig sajt.

## Läs först

1. `SPEC.md`: kartan över alla delar och i vilken ordning de byggs.
2. Specen för den del som byggs nu, i `specs/`.
3. `tasks/plan.md` och `tasks/todo.md`: etapper, uppgifter och kontrollpunkter.
4. Underlag när du behöver det: `docs/kravspec.md` och `docs/datamodell.md`. Om de krockar gäller datamodellen.

## Så arbetar du

Bygg efter planen, aldrig direkt mot slutresultatet.

1. **Ta första obockade uppgiften** i `tasks/todo.md`. Bara en i taget.
2. **Läs uppgiftens krav, kontroll och filer** innan du skriver kod.
3. **Skriv testet först** när det går. Se det misslyckas, skriv koden, se det gå igenom.
4. **Kör `pnpm check`** (och `pnpm test:e2e` när uppgiften rör ett flöde). Allt ska vara grönt.
5. **Bocka av** uppgiften i `tasks/todo.md` och gör en commit per uppgift med ett tydligt meddelande på svenska, till exempel `grund: lägg till admins-tabell med RLS`.
6. **Vid en kontrollpunkt: stanna.** Berätta kort för Anton vad som fungerar, hur han provar det själv och vad nästa etapp gör. Vänta på hans klartecken.
7. **Om något i specen är fel eller saknas: stanna.** Föreslå ändringen i specen, vänta på godkännande, uppdatera specen och sedan koden. Aldrig tvärtom.
8. **Fastnar du** (samma fel tre gånger, eller något du inte förstår): stanna och beskriv problemet i stället för att prova vilt.

## Modellval

Projektet körs med `opusplan`: Opus när Claude Code är i planläge, Sonnet när den bygger.

- **Början av varje etapp:** planläge. Gå igenom etappens uppgifter i `tasks/todo.md` mot specen och koden som finns, och peka ut risker och oklarheter innan något byggs. Vänta på Antons klartecken.
- **Själva bygget:** vanligt läge. En uppgift i taget enligt listan ovan.
- **När en ny spec och plan ska skrivas:** planläge.
- **Säg till om byte.** Om du fastnar (samma fel tre gånger), eller om en uppgift rör säkerhetsregler, triggers eller annan svår databaslogik: stanna och föreslå att Anton växlar till planläge eller till Opus med `/model opus`. När det rullar igen, föreslå att han går tillbaka till `/model opusplan`.
- **Nytt samtal efter varje kontrollpunkt.** Påminn Anton om `/clear`. Allt som behövs står i filerna.

Anton är kreatör, inte utvecklare. Förklara på vanlig svenska, kort, och säg alltid exakt vad han behöver göra själv (till exempel klistra in en nyckel eller klicka i en panel).

## Gränser

**Gör alltid**
- Kör `pnpm check` före varje commit.
- Skriv eller uppdatera test i samma uppgift som koden.
- Lägg varje databasändring som en ny fil i `supabase/migrations/`.
- Slå på Row Level Security på varje ny tabell i samma migrering som skapar den.
- Ge behörigheter uttryckligen i samma migrering (`grant ... to anon, authenticated`). Supabase-projektet öppnar inte nya tabeller för API:t automatiskt, så utan grant syns inget.
- Uppdatera `.env.example` när en ny nyckel behövs.
- Arbeta på en gren per etapp (`etapp-1-skelett` och så vidare) och öppna en pull request vid kontrollpunkten.
- Säg alltid vilken tjänst och vilket projekt Anton ska klicka i (till exempel "i Supabase, projektet recensera-allt-staging"), aldrig bara "panelen".

**Migreringar mot molnet** (hela rutinen står i `README.md` under "Staging och migreringar")
- Supabase CLI är normalt länkat mot staging. Kontrollera `supabase/.temp/project-ref` före varje push.
- Ordning: lokalt och CI gröna, sedan staging, sedan skarpt före merge. Varje steg med `db push --remote --dry-run` först och Antons klartecken före riktig push.
- Bara tilläggande migreringar: inget tas bort eller döps om i samma steg.
- Förhandsadresserna i Vercel pratar med staging, aldrig med den skarpa databasen.

**Fråga först**
- Nya npm-paket.
- Databasändringar utöver det som står i specen.
- Allt som rör produktionsdatabasen, Supabase-panelen eller Vercel.
- Ändringar i en spec.
- Att ta bort, hoppa över eller försvaga ett test.

**Gör aldrig**
- Lägg nycklar, lösenord eller e-postadresser i repot. De hör hemma i `.env.local` (som aldrig committas) och i Vercel.
- Redigera en migrering som redan körts.
- Stäng av Row Level Security.
- Låt AI skriva text som visas som användartext. AI ordnar, människor skriver.
- Pusha direkt till `main` utan gröna kontroller.

## Språk i gränssnittet

- Allt användaren ser är på svenska, med svensk sortering och svenska datum.
- Rubriker och knappar i meningsform: "Skriv ett omdöme", inte "Skriv Ett Omdöme".
- Ingen tankstreck (—) i gränssnittstext. Använd komma, kolon eller parentes.
- Kod, variabler och funktioner på engelska.

## När en del är klar

Uppdatera status i kartan i `SPEC.md`. Nästa del får en egen spec i `specs/` innan någon kod skrivs. Om skillsen `spec-driven-development` och `planning-and-task-breakdown` finns tillgängliga, använd dem för spec och plan.
