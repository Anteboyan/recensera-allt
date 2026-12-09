# Etapp 8: plan, granskning och beslut

Skriven 9 december 2026. T31 och T32 byggdes medan Anton sov och granskades innan T33 byggdes. Anton godkände planen samma dag.

## Granskning av T31 och T32

Slutsats: inget behöver ändras i databasen, ingen ny migrering. `pnpm check` grönt (118 pgTAP-test).

1. **Minst en primär** är en constraint trigger som kontrolleras i slutet av transaktionen. `koppla_foralder` och `byt_primar_foralder` sätter den till deferred själva. Inställningen gäller resten av anroparens transaktion, men varje anrop via API:t är en egen transaktion.
2. **Ta bort den primära föräldern** när det finns fler stoppas vid commit. Kontrollrummet väljer ingen ny primär i tysthet utan ber Anton byta primär först ("Hjälpa till, inte göra om").
3. **Egen förälder:** triggern körs före check-regeln, så felet blir i praktiken `sak_relationer_cykel`. Koden stoppar fallet innan databasen anropas, och `fel.ts` känner igen båda.
4. **Relationer med status `foreslagen`** räknas i cykelspärren (bra: de kan aldrig godkännas till en cykel) och i primärreglerna. Inget skapar föreslagna relationer än. Hur en föreslagen primär ska fungera avgörs i `kontrollrum` eller `ai-ordning` (öppen fråga 3 i specen).
5. **`brodsmulor`** körs som security invoker. RLS döljer relationer till dolda saker, så kedjan slutar vid närmaste synliga sak för besökare. Admin ser hela kedjan, även dolda saker.
6. **Rättigheter:** triggerfunktionerna är security definer med tom `search_path` och går inte att anropa direkt. Trädfunktionerna är security invoker med egen admin-kontroll och RLS.
7. **Samtidiga kopplingar:** ett lås för hela trädet hindrar att två kopplingar tillsammans bildar en cykel.

## T33: beslut

- **Söka fram en förälder** utan delen `sok`: textfält med `<datalist>` över sakernas namn, som för taggar. Servern letar upp saken med `sammaNamn()`. Inget exakt namn ger "Det finns ingen sak som heter X." Byts mot `sok` när den finns.
- **Typ** väljs i en lista, standard Underart.
- **Toppkategorier** visar "Toppkategorier har ingen förälder." i stället för formuläret.
- **Felmeddelanden** i `src/lib/saker/fel.ts` (`relationErrorMessage`), testade i `tests/unit/saker-validering.test.ts`.

## Kommandon mot molnet (körs inte förrän Anton sagt ja)

```
cat supabase/.temp/project-ref                     # ska vara lhxovclttyiopyvgnqcj (staging)
pnpm exec supabase db push --remote --dry-run      # väntat: 20261209050000_sak_relationer.sql, 20261209060000_tradfunktioner.sql
pnpm exec supabase db push --remote --yes          # först efter klartecken för just den pushen
```

Skarpt, efter nytt klartecken vid kontrollpunkt 8:

```
pnpm exec supabase link --project-ref wzjyofrteerhldoeubjg
pnpm exec supabase db push --remote --dry-run
pnpm exec supabase db push --remote --yes          # först efter klartecken
pnpm exec supabase link --project-ref lhxovclttyiopyvgnqcj
```
