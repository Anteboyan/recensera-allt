# Recensera allt: datamodell v1

> Kopia av datamodellen i Claude Docs, 7 december 2026. Den är nyare än kravspecen och gäller om de två krockar.

Allt kretsar kring två saker: **saker** och **profiler**. Allt annat är kopplingar mellan dem. Modellen är tänkt för Postgres i Supabase och bygger på kravspecen och wireframes v5.

## Översikt

Modellen har 24 tabeller i sex grupper: Innehåll, Omdömen, Bilder, Människor, Startsidan och Drift.

Omdömen och bilder hänger på en sak via `sak_id`, och på personen som skrev dem via `profil_id`. Startsidan och driften läser från allt annat men äger inget eget innehåll.

## Tabeller

Varje tabell har också `id` och `skapad`, som inte upprepas nedan.

| Grupp | Tabell | Viktiga fält | Till för |
| --- | --- | --- | --- |
| Innehåll | saker | namn, slug, beskrivning, toppkategori, status (synlig, granskas, dold), skapad_av | Allt som går att recensera, även kategorier |
| Innehåll | sak_relationer | förälder_id, barn_id, typ (variant, underart), primär, status (godkänd, föreslagen) | Trädet. En sak kan ha flera föräldrar, en är primär och styr brödsmulor och adress. Nya kopplingar som skribenten godkänt syns direkt och kollas i efterhand, ifrågasatta väntar |
| Innehåll | alias | sak_id, namn | Andra namn på samma sak, till exempel efter en sammanslagning |
| Innehåll | taggar | namn, slug | Fria taggar som stämning och sammanhang |
| Innehåll | sak_taggar | sak_id, tagg_id, satt_av | Vilka taggar en sak har |
| Omdömen | recensioner | sak_id, profil_id, betyg (heltal 1–5), text (minst 140 tecken), rubrik (frivillig), svar_till, status, ändrad | Ett omdöme per person och sak. Med rubrik och längre text blir det en hel recension. Det är detta som räknas in i snittet |
| Omdömen | reaktioner | recension_id, profil_id, typ (fint skrivet, känner igen mig) | Bara uppskattning på recensioner: ingen text, inga nedröster. Känner igen mig är relate och väger tyngst i datan, Fint skrivet är beröm oavsett åsikt. Knappen Håller inte med är ingen reaktion: den öppnar ett eget omdöme som måste skrivas klart innan något sparas. En av varje typ per person och recension |
| Omdömen | läsningar | recension_id, profil_id, öppnad, läst_klart | När någon öppnat en recension och när den lästs klart. Se Läs först, tyck sen |
| Bilder | bilder | sak_id, uppladdad_av, fil, status | Bildförslag till en sak |
| Bilder | bildröster | bild_id, profil_id | En röst per person och sak, går att flytta |
| Människor | profiler | smeknamn, presentation, låt, nivå, gästbok_läge (privat, modererad, öppen), visa_senast_inne, region (frivilligt län, visas aldrig på profilen) | Den publika delen av ett konto. E-posten ligger bara i inloggningssystemet |
| Människor | följer | följare_id, följd_id | Vem som följer vem |
| Människor | gästboksinlägg | till_profil, från_profil, text, status (väntar, synlig, dold) | Gästboken. Ingen meddelandefunktion: vill man prata vidare tar man det på annat håll |
| Människor | profilstil | profil_id, lager, färg, typsnitt, bakgrund, dekor (json), egen_css | Allt i Redigera min sida |
| Människor | märken | namn, beskrivning, regel, hemligt | Alla märken som finns |
| Människor | profil_märken | profil_id, märke_id, fått | Vem som har vilket märke |
| Startsidan | dagens_sak | datum, sak_id, vald_av | Planeras i kontrollrummet |
| Startsidan | dueller | datum, fråga, sak_a, sak_b | Kvällens duell |
| Startsidan | duellröster | duell_id, profil_id, val | En röst per person och duell |
| Startsidan | veckans_recension | vecka, recension_id | Lyfts på startsidan |
| Drift | anmälningar | vad (typ och id), av, skäl, status | När någon anmäler en recension, bild, sak eller ett inlägg |
| Drift | förslag | typ (sammanslagning, ny kategori, ny förälder, tagg till sak), data (json), källa (AI eller person), motivering, status | Kön i kontrollrummet |
| Drift | logg | vem (person eller AI), vad, varför, när | Allt som tagits bort eller ändrats |
| Drift | saksiffror | sak_id, antal, snitt, viktat, spridning, rang_mest, rang_bäst, trend | Färdigräknade siffror, uppdateras löpande, se Beräkningar |

## Regler som databasen håller

De här reglerna ligger i själva databasen, så att de gäller även om något i koden blir fel.

- **Betyg är heltal 1–5.** Inga halva steg. Bara snittet av många betyg får decimaler.
- **Ett omdöme per person och sak.** Betyget kräver alltid en text på minst 140 tecken. Med rubrik och längre text blir det en hel recension. Omdömet går att ändra.
- **Ett svar är personens enda omdöme av saken.** `svar_till` pekar på recensionen man svarar på, och båda måste gälla samma sak. Man kan alltså svara en gång, och inte på sig själv.
- **Inga cykler i trädet.** En sak kan inte bli sin egen förälder, varken direkt eller via andra saker.
- **Exakt en primär förälder** för varje sak som har föräldrar. Toppkategorierna har ingen förälder.
- **Bara invändningar granskas i förväg.** Håller skribenten med AI:ns förslag publiceras saken direkt, även när förslaget är en ny kategori, som då hamnar i kontrollrummet för en koll i efterhand. Har skribenten invänt med en motivering väntar saken och omdömet tills Anton godkänt dem.
- **Unika namn och alias.** Två saker kan inte heta exakt samma sak, och ett alias kan inte krocka med ett namn.
- **Gästboken följer ägarens val.** Privat syns bara för ägaren, modererad visar bara inlägg ägaren släppt fram, öppen visar allt.
- **En röst per person** och bildomröstning, och per duell.
- **Inget raderas på riktigt direkt.** Borttaget innehåll får status dold och en rad i loggen. Det rensas helt efter en tid, eller direkt om någon raderar sitt konto.

### Läs först, tyck sen

Reaktioner och Håller inte med går bara att använda när man faktiskt har läst texten. Det gör upplevelsen långsammare och mer äkta.

- **Tabellen `läsningar`** (recension_id, profil_id, öppnad, läst_klart) sparar när någon öppnar en recension och när den lästs klart. Den räknas till Omdömen och byggs i steg 2.
- **Krav för att läsa klart:** man har scrollat till slutet av texten och varit på sidan minst en viss tid. Tiden beror på längden, ungefär antal ord delat med 400 ord per minut, minst 5 och högst 60 sekunder. Startvärde, testas senare: logga först, lås sedan.
- **Kontrollen görs i databasen,** inte bara i webbläsaren: en reaktion eller ett svar godkänns bara om det finns en läsning där tiden mellan öppnad och nu är tillräcklig och scrollen nått slutet. Den som försöker fuska via koden kommer inte runt det.
- **Bonus:** samma tabell ger riktiga siffror för mest lästa, beräknat på läsningar som fullföljts, inte bara sidvisningar.

## Kategorisering steg för steg

Trädet växer hela tiden, och det sker i samarbete mellan AI, skribenten och Anton. AI föreslår, skribenten väljer, Anton godkänner allt nytt.

1. **Skribenten skriver om en ny sak.** AI (Claude, i bakgrunden) läser namnet och texten och föreslår två till tre platser i trädet. Förslagen kan vara befintliga kategorier eller en ny underkategori, även under en förälder som inte finns än.
2. **Skribenten väljer bland AI:ns förslag.** Skribenten kan aldrig skriva en kategori själv.
3. **Inte nöjd?** Skribenten väljer det närmaste förslaget och skriver en kort motivering. Motiveringen hamnar i kön.
4. **Håller skribenten med publiceras allt direkt.** Det gäller även när AI:ns förslag är en ny kategori, som då hamnar i kontrollrummet för en koll i efterhand. Bara när skribenten skrivit en motivering väntar hela saken med omdömet tills Anton godkänt den. Skribenten ser sin egen text med märkningen "väntar på granskning" och får ett mejl när den är godkänd.
5. **AI städar i efterhand.** Den hittar dubbletter, saker utan hemvist och taggar som vuxit sig stora, och lägger förslag i kön.

### AI:ns regler för bra kategorier

- Använd en befintlig kategori hellre än att skapa en ny.
- En kategori svarar på frågan "vilken sorts sak är det?". Stämningar och känsloord som mysigt eller jobbigt blir taggar, aldrig kategorier.
- Namn på svenska, vardagliga, korta och i plural där det går: Veckodagar, Ljud i köket.
- Föreslå inte en ny underkategori förrän det finns minst tre saker som passar i den.
- Kolla namn och alias så att det inte blir synonymer eller dubbletter.
- Max fyra nivåer under en toppkategori.
- Inga kategorier för politik eller namngivna privatpersoner.
- AI skriver aldrig om eller lägger till något i användarens text.

## Beräkningar

Alla siffror räknas fram i databasen och sparas i `saksiffror`, så att sidorna laddar snabbt. Talen nedan är startvärden som justeras när det finns riktig aktivitet.

### Viktat betyg

Det som visas på en saksida är det vanliga medelvärdet med en decimal och antalet omdömen, till exempel 2,4 av 5 · 38 omdömen. Det viktade betyget syns aldrig som en siffra. Det används bara för att sortera topplistor, så att högt betyg från många väger tyngre än högt betyg från få. Under listorna står bara: "Topplistan tar hänsyn till hur många som tyckt."

```
viktat = (C · m + summan av alla betyg) / (C + n)
```

Formeln drar sakens snitt mot sajtens genomsnitt *m* när det finns få omdömen, och släpper taget ju fler som tyckt. *n* är antalet omdömen för saken och *C* styr hur länge dragningen håller i sig. Startvärde: C = 10. Med m = 3 hamnar en sak med sex femmor på 3,75 i sorteringen, medan en sak med 300 omdömen och snitt 4,7 hamnar på 4,65. Det är bara räknetekniken bakom sorteringen. Inga påhittade betyg sparas eller visas någonstans.

### Övriga siffror

| Siffra | Hur den räknas | Startvärde |
| --- | --- | --- |
| Snitt som visas | Vanligt medelvärde med en decimal, alltid med antal bredvid | Visas från 5 omdömen |
| Topplistan bäst och sämst | Sorteras på viktat betyg | Minst 5 omdömen för att vara med |
| Mest oense | Spridningen i betygen (standardavvikelse), viktad på samma sätt så att stor oenighet bland många går före lite oenighet bland få | Minst 20 omdömen |
| Rangmärken som TOPP 1 % | Sakens plats bland alla saker i procent, på antal omdömen eller viktat betyg | Topp 0,5 %, 1 % och 5 % |
| Plats i kategori, till exempel #47 av 412 i Tider | Sakens plats på viktat betyg under kategorin, alla nivåer | Visas alltid |
| Trendande | Aktivitet de senaste 48 timmarna, dividerad med hur gammal den är, ungefär som Hacker News | Uppdateras varje timme |
| Lyfta recensioner | Kombination av reaktioner (känner igen mig väger tyngst), om recensionen ingår i en ordbattle, hur oense folk är om saken och hur många märken skribenten har. Används för Mest uppskattade, Veckans recension och förslag i kontrollrummet | Vikterna sätts när det finns data |
| Ordbattle vunnen | Svaret har fått fler reaktioner än recensionen det svarar på, efter minst en vecka | Minst 10 reaktioner totalt |
| Nivåer | Antal omdömen som minst en annan person reagerat på, samt hur länge man varit aktiv | Ny, Etablerad (10), Trogen (50), Legend (sätts av Anton) |
| Rang för recensenter | Plats på antal omdömen, visas på profilen | Visas alltid |
| Märken | Varje märke har en regel i tabellen `märken` som kontrolleras när något händer | Se kravspecen |

Antal tecken räknas aldrig in i nivåer eller märken.

### Så tycker Sverige

Den som vill kan ange sitt län. Det visas aldrig på profilen eller vid en recension, bara samlat på saksidan, till exempel "Måndag får 2,1 i Stockholm och 2,9 i Norrbotten".

- Ett län visas först när minst 10 personer därifrån har tyckt om saken, så att ingen enskild person går att peka ut.
- Länet går att ta bort när som helst och räknas då bort ur alla siffror.

## Säkerhet och integritet

Supabase sköter inloggning och behörigheter direkt i databasen, så att varje rad bara kan läsas och ändras av rätt person.

| Roll | Får |
| --- | --- |
| Besökare utan konto | Läsa allt som är synligt |
| Medlem | Betygsätta, recensera, svara, reagera, föreslå, anmäla, skriva i gästböcker, ändra sin egen profil och sitt eget innehåll |
| Etablerad | Dessutom rösta på bilder och föreslå föräldrar och sammanslagningar |
| Betrodd | Dessutom avgöra enklare ärenden i kön |
| Anton (admin) | Allt, via kontrollrummet |

- **Det enda som syns utåt om en person:** smeknamn, medlem sedan, antal omdömen, rang på antal omdömen, nivå och märken. Plus det personen själv väljer att visa på sin sida, som presentation, låt och senast inne.
- **E-post:** ligger skyddad i inloggningssystemet och syns aldrig i de publika tabellerna. Den används bara för inloggningslänkar och när sajten behöver nå personen, aldrig av andra användare och aldrig för utskick.
- **Kontakt mellan användare:** bara via gästboken. Ingen meddelandefunktion.
- **Radera konto:** profil, omdömen och gästboksinlägg tas bort helt. Svar som pekar på en raderad recension står kvar, men märks "svar till en borttagen recension".
- **Egen CSS** sparas som text men visas bara efter att den filtrerats, och aldrig utanför den egna ytan.
- **AI (Claude, via Anthropics API)** läser nytt innehåll för kategorisering och moderering, men skriver bara i `förslag` och `logg`, aldrig i användarnas texter. Personuppgiftsbiträdesavtal och var data behandlas behöver kontrolleras före lansering.

## Det som byggs först

Första versionen är Antons egen och behöver 11 av de 24 tabellerna. Resten läggs till när fler släpps in, utan att de första behöver byggas om.

| Steg | Tabeller | Vad det ger |
| --- | --- | --- |
| 1. Anton ensam | saker, sak_relationer, alias, taggar, sak_taggar, recensioner, profiler, saksiffror, förslag, logg, dagens_sak | Saker, trädet, betyg och recensioner, sök, kategorisidor, topplistor och kontrollrummet |
| 2. Första gästerna | reaktioner, läsningar, anmälningar, bilder, bildröster | Andra kan skriva, reagera, anmäla och rösta på bilder |
| 3. Communityn | följer, gästboksinlägg, profilstil, märken, profil_märken, dueller, duellröster, veckans_recension | Profiler med egen stil, gästböcker, märken och duellen |

Sök behöver ingen egen tabell. Det byggs med Postgres fulltextsök på svenska, likhet på stavning och betydelsesök (pgvector) på `saker` och `alias`, enligt researchen.

## Öppna frågor

- [ ] Hur många invändningar mot kategorier kommer in? Om kön växer för snabbt kan betrodda användare få godkänna enkla fall.
- [ ] Hur länge sparas dolt innehåll innan det rensas? Förslag: 90 dagar.
- [ ] Personuppgiftsbiträdesavtal med Anthropic och Supabase, och var data lagras.
- [ ] Samlarmärken per toppkategori: förslag finns i chatten, beslut behövs.
