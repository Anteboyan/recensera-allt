# Plan: omdomen

Bygger `specs/omdomen.md` i två etapper. Numreringen fortsätter från sakregister (etapp 5–8, T20–T34), som ligger i `tasks/arkiv/`. Varje etapp slutar med en kontrollpunkt där Claude Code stannar och Anton provar själv. Etappens migreringar körs mot staging vid kontrollpunkten och mot skarpt först efter Antons klartecken, före merge (rutinen i `README.md`).

## Etapp 9: profiler och omdömen

Tabellerna `profiler` och `recensioner`, sidan "Min profil" och rutan "Ditt omdöme" på sakens sida i kontrollrummet.

- Uppgifter: T35–T38
- Gren: `etapp-9-omdomen`
- Föreslå `/model opus` för T37 (RLS för flera roller och en trigger).

**Kontrollpunkt 9:** Anton sätter sitt smeknamn och skriver, ändrar och döljer ett omdöme om Måndag, lokalt och på förhandsadressen. En text under 140 tecken ger ett meddelande på svenska.

## Etapp 10: svar och saksiffror

Svarsreglerna i databasen, saksiffrorna som räknas om automatiskt, siffrorna och listan "Mina omdömen" i kontrollrummet, och till sist allt ut skarpt.

- Uppgifter: T39–T42
- Gren: `etapp-10-saksiffror`
- Föreslå `/model opus` för T39 och T40 (triggrar och en funktion med `security definer`).

**Kontrollpunkt 10 (omdomen klart):** Anton gör testet under "Klart när" i specen, skarpt.

## Beroenden

```
T35 profiler ─→ T36 Min profil
      │
      └─→ T37 recensioner ─→ T38 Ditt omdöme
                 │
                 ├─→ T39 svar
                 └─→ T40 saksiffror ─→ T41 siffror och lista ─→ T42 skarpt
```

## Risker

| Risk | Vad vi gör |
|---|---|
| Reglerna gäller alla användare, men i steg 1 finns bara Anton | pgTAP-testerna skapar minst två påhittade användare och provar varje regel som ägare, annan inloggad, besökare och admin |
| Utan profil kan Anton inte skriva omdömen | T38 visar en tydlig länk till "Min profil" i stället för formuläret |
| `rakna_om_saksiffror()` kör med `security definer` | Tom `search_path`, fullt kvalificerade namn, ingen `execute` till `anon` eller `authenticated`. Test att ingen kan skriva i `saksiffror` direkt |
| Omräkning av hela tabellen blir långsam med många saker | Godtagbart i steg 1. Står som öppen fråga i specen |
| En användare kan ta fram ett omdöme som admin dolt | Ingen risk i steg 1. Stängs med modereringen i steg 2 (öppen fråga i specen) |
| Svarsregeln kan inte provas i gränssnittet | Den provas bara i pgTAP. Inget gränssnitt för svar i steg 1 |
| Formuläret frestar till nytt paket för validering | Ingen ny dependency utan fråga. Enkel egen validering räcker, som i sakregister |
