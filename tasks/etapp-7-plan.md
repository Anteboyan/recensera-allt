# Etapp 7: plan, risker och beslut

Skriven 9 december 2026 av Claude medan Anton sov. Anton gav klartecken att bygga vidare utan att vänta på genomgång. Allt nedan är förslag som redan är byggda lokalt. Rätta det som är fel, så ändrar jag före staging.

## Risker och oklarheter, och hur de lösts

1. **Namnkrock mellan saker och alias.** Ett unikt index kan inte spänna över två tabeller, så det blir en trigger (`stoppa_namnkrock`) på båda tabellerna. Den jämför `lower(trim(namn)) collate "C"`, alltså exakt samma uttryck som indexet `saker_namn_unik`, så att trigger och index är överens om vad som är "samma namn" (Å = å, kantmellanslag räknas inte). `lower()` körs med svensk sortering (`sv-x-icu`). Triggern:
   - körs vid insert och när namnet ändras (`update of namn`)
   - är `security definer` med tom `search_path`, så att den ser dolda saker även om RLS skulle dölja dem
   - tar ett lås per namn (`pg_advisory_xact_lock`) så att två samtidiga sparningar i olika tabeller inte båda kommer igenom
   - räknar dolda saker, som indexet gör
   - kastar felkod `23505` med namnen `sak_namn_krockar_med_alias` eller `alias_namn_krockar_med_sak` i meddelandet, så att `fel.ts` kan känna igen dem på samma sätt som indexen.
2. **Sortering:** `namn` i både `alias` och `taggar` får `collate "sv-x-icu"`, som `saker`. Då blir listorna i kontrollrummet i svensk ordning.
3. **Svenska felmeddelanden** i `src/lib/saker/fel.ts`:
   - sak krockar med alias: "Det finns redan ett alias som heter X."
   - alias krockar med sak: "Det finns redan en sak som heter X."
   - alias krockar med alias (`alias_namn_unik`): "Det finns redan ett alias som heter X."
   - tagg finns redan (`taggar_namn_unik`): "Det finns redan en tagg som heter X."
   - saken har redan taggen (`sak_taggar_par_unik`): "Saken har redan taggen X."
4. **Slug för taggar:** samma `slugify()` och samma `-2`-regel som för saker. Taggarnas slug är unik bland taggar, inte mot saker (egen tabell, egen adress senare).
5. **När en sak döljs:** alias och taggkopplingar ligger kvar men syns inte för besökare (RLS kräver att saken är synlig). Visas saken igen kommer de tillbaka. Aliasets namn är fortfarande upptaget, precis som en dold saks namn.
6. **Radering:** saker raderas aldrig, så `on delete cascade` på alias och sak_taggar slår bara till om någon med full åtkomst raderar en sak direkt i databasen. Testat i pgTAP.
7. **Välja eller skapa tagg** i kontrollrummet: ett textfält med förslag på befintliga taggar. Finns taggen redan (oavsett skiftläge) används den, annars skapas den.

## Migreringar, i körordning

1. `20261209030000_alias.sql`: tabellen `alias`, unikt index `alias_namn_unik`, index på `sak_id`, triggerfunktionen `stoppa_namnkrock()` och triggers på `saker` och `alias`, RLS (egen läsregel för `anon` utan `is_admin()`), grants.
2. `20261209040000_taggar.sql`: tabellerna `taggar` och `sak_taggar`, unika regler, check-regler för namn och slug, `satt_av default auth.uid()`, RLS (egen läsregel för `anon`), grants.

Båda är bara tilläggande. Triggern på `saker` är en ny regel, ingen ändring av något befintligt.

## Kommandon mot molnet (körs inte förrän Anton sagt ja)

```
cat supabase/.temp/project-ref                     # ska vara lhxovclttyiopyvgnqcj (staging)
pnpm exec supabase db push --remote --dry-run      # Anton läser listan
pnpm exec supabase db push --remote --yes          # först efter klartecken för just den pushen
```

Skarpt, efter nytt klartecken vid kontrollpunkt 7:

```
pnpm exec supabase link --project-ref wzjyofrteerhldoeubjg
pnpm exec supabase db push --remote --dry-run
pnpm exec supabase db push --remote --yes          # först efter klartecken
pnpm exec supabase link --project-ref lhxovclttyiopyvgnqcj
```
