# Plan: sakregister

Bygger `specs/sakregister.md` i fyra etapper. Numreringen fortsätter från grund (etapp 1–4, T1–T19), som ligger i `tasks/arkiv/`. Varje etapp slutar med en kontrollpunkt där Claude Code stannar och Anton provar själv. Från etapp 6 körs etappens migreringar mot staging vid kontrollpunkten och mot skarpt först efter Antons klartecken, före merge (rutinen i specen).

## Etapp 5: testmiljö

Ett staging-projekt i Supabase som förhandsadresserna på Vercel pekar på, så att migreringar kan provas innan de körs skarpt.

- Uppgifter: T22a (görs först), T20–T23
- Gren: `etapp-5-testmiljo`
- Kräver Antons händer: skapa projektet, inställningar i Supabase-panelen och Vercel, klartecken före varje `db push`.

**Kontrollpunkt 5:** Anton öppnar en förhandsadress, loggar in mot staging och når `/kontrollrum`. Den skarpa sajten är opåverkad.

## Etapp 6: saker

Tabellen `saker`, de elva toppkategorierna och kontrollrummets lista och formulär för saker.

- Uppgifter: T24–T27
- Gren: `etapp-6-saker`

**Kontrollpunkt 6:** Anton skapar, ändrar och döljer en sak lokalt och på förhandsadressen. De elva toppkategorierna syns i listan.

## Etapp 7: alias och taggar

Andra namn på saker, regeln att namn och alias inte får krocka, och fria taggar.

- Uppgifter: T28–T30
- Gren: `etapp-7-alias-taggar`
- Föreslå `/model opus` för T28 (trigger över två tabeller).

**Kontrollpunkt 7:** Anton lägger till aliaset "Måndagar" och taggen "jobbigt" på Måndag. Ett alias som krockar med ett saknamn ger ett felmeddelande på svenska.

## Etapp 8: trädet

Föräldrar och barn med databasregler för cykler och primär förälder, brödsmulor, och till sist allt ut skarpt.

- Uppgifter: T31–T34
- Gren: `etapp-8-tradet`
- Föreslå `/model opus` för T31 och T32 (svåraste databaslogiken hittills).

**Kontrollpunkt 8 (sakregister klart):** Anton gör testet under "Klart när" i specen, skarpt.

## Risker

| Risk | Vad vi gör |
|---|---|
| Trädreglerna (cykler, exakt en primär) är den svåraste databaslogiken hittills | Egen etapp, Opus, pgTAP-test skrivs först för varje regel. "Minst en primär" kontrolleras i slutet av transaktionen. |
| Namnkrock mellan två tabeller går inte att lösa med en vanlig unik-regel | Trigger på båda tabellerna. Två samtidiga skrivningar kan i teorin slinka förbi, men med Anton ensam är det försumbart. Kan stängas med lås senare. |
| Svensk sortering i databasen (ICU) finns kanske inte i Supabase | Kontrolleras i T25. Annars sorteras i koden med `Intl.Collator("sv")`. |
| Staging och skarpt glider isär | Samma migreringar i samma ordning, alltid `--dry-run` först. Staging får återställas om det behövs. |
| Gratisprojekt i Supabase pausas efter en tids inaktivitet | Anton väcker staging i panelen vid behov. Gränserna kontrolleras i T20. |
| Inloggningslänken gick alltid till Site URL, så förhandsadresser kunde inte logga in | T22a: koden skickar med adressen och mallen använder `{{ .RedirectTo }}`. Jokertecken stöds (kontrollerat 8 december 2026). |
| Ändringar av alias, taggar och relationer loggas inte förrän `logg` finns | Godtagbart med Anton ensam. Saker raderas aldrig, bara döljs. |
| Formulärvalidering frestar till nytt paket | Ingen ny dependency utan fråga. Enkel egen validering räcker. |
