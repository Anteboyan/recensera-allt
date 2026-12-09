# Recensera allt: kravspec v1

> Kopia av kravspecen i Claude Docs, 6 december 2026. Vissa beslut har tagits senare och står i `docs/datamodell.md`. Om de två krockar gäller datamodellen. Exempel: reaktionerna heter nu "Känner igen mig" och "Fint skrivet", "Håller inte med" öppnar ett eget svarsomdöme, och man måste ha läst klart en recension innan man kan reagera eller svara.

## Idén och känslan

Recensera allt är en sajt där man kan recensera precis vad som helst: Göteborg, björken utanför fönstret, söndagsångest, första måndagen på året. Tjusningen sitter i de små, konstiga detaljerna som man har en stark känsla för och som andra känner igen sig i.

- **Arbetsnamn:** Recensera allt, Review everything eller bara Allt. Inte bestämt.
- **Typ av projekt:** hobbyprojekt, men byggt och lanserat som en riktig sajt.
- **Ton:** lekfull och rolig, men eftertänksam.
- **Känsla:** tidigt 2000-tal i det sociala. Kronologiskt flöde, profiler med egen prägel, gästböcker. Ingen algoritmisk scroll.
- **Format:** text först, korta eller långa recensioner. Bilder ja, video nej.

**Start:** sajten börjar som Antons egen grej, där han recenserar saker för sitt eget nöjes skull. Den lanseras för andra först när den vuxit organiskt en bit. Storlek är inget mål i början.

## Byggstenar

Sajten består av fem saker: sak, recension, bild, profil och taggar. Det som gör den speciell är att saker kan ha varianter, ordnade som föräldrar och barn.

| Byggsten | Vad den innehåller |
| --- | --- |
| Sak | Namn, kort beskrivning, huvudbild eller typografisk bild, viktat betyg, rangmärken, taggar, föräldrar och barn |
| Betyg | 1–5, heltal, alltid med en text på minst 140 tecken. Räknas in i snittet. Kräver konto. |
| Recension | Betyg 1–5, rubrik och text. Kan vara ett svar på en annan recension. Två reaktioner från andra: "fint skrivet" och "känner igen mig" |
| Bild | Uppladdad till en sak, andra röstar, flest röster blir huvudbild. Ingen bild är ett giltigt läge, då visas en typografisk bild. |
| Profil | Smeknamn, presentation, egen stil, gästbok, senast inne, nivå, alla egna recensioner och betyg |
| Taggar | Fria och kombinerbara. Stämning, sammanhang och tema är taggar, inte kategorier. |

### Varianter

En sak kan ha barn som är mer specifika varianter av den. "Måndag" är förälder till "första måndagen på året" och "måndagar på semestern". En variant kan ha flera föräldrar: "julafton hos morbror" hör till både julafton och morbror. På en föräldersida syns barnen som en lista man kan dyka ner i.

Varianterna löser också dubblettproblemet. "Björk" och "vårtbjörk" blir förälder och barn i stället för två konkurrerande sidor.

## Sidor

Sajten har åtta sidtyper. Sak-sidan och skriv-flödet är hjärtat, startsidan är det som får folk att komma tillbaka.

| Sida | Innehåll |
| --- | --- |
| Startsida | Moduler som lyfter fram olika saker: senaste, mest lästa, trendande, för dig, knappt läst. Fler moduler läggs till med tiden. |
| Kategorisida | Listar saker inom ett huvudfack, en tagg eller en kombination av taggar. Här kommer folk att bläddra mest. |
| Sak-sida | Huvudbild, samlat betyg, alla recensioner av saken, bildröstningen, varianter (barn och föräldrar) och liknande saker. En sak med många barn fungerar som en kategorisida. |
| Recensionssida | En enskild recension med egen adress, så att den går att länka till och dela |
| Skriv recension | Sök efter saken först. Finns den inte skapar man den i samma flöde, med AI-förslag på taggar och möjliga föräldrar. |
| Profil | Användarens recensioner, gästbok, presentation och egen stil |
| Sök | Söker på betydelse, inte bara exakta ord |
| Om och regler | Vad sajten är, vad man får recensera och hur modereringen fungerar |

### Kategorisida eller sak-sida

Gränsen är flytande, och det är en styrka. "Städer" är en kategori som listar Göteborg, Ulricehamn och Paris, men "städer" kan också recenseras som sak. Förslaget är att kategorisidan visar recensionerna av själva kategorin överst och sakerna under. Samma mall används för en förälder med många barn, som "måndag".

## Hitta och upptäcka

Att det är lätt att hitta är avgörande, och det bygger på tre delar: kategorier som växer, sök som förstår betydelse och rekommendationer.

### Kategorier i två lager

- **Elva huvudfack:** Platser, Natur, Tider, Händelser och ögonblick, Göranden och vanor, Känslor och tillstånd, Sinnesintryck, Mat och dryck, Ting, Människor och roller, Kultur. Alla svarar på frågan "vilken sorts sak är det här?". Namnen kan finslipas.
- **Alla elva från start,** men de mest populära lyfts fram större så att menyn inte känns som elva lika stora val.
- **Allt är en sak.** En kategori är en sak med barn, och en sak kan ha flera föräldrar.
- **Taggar:** fria och kombinerbara. AI föreslår taggar när en sak skapas och användaren väljer.
- **Växer med tiden:** taggar som används mycket kan bli egna saker med barn, efter godkännande.

### Sök

Söket ska förstå betydelse. Den som skriver "gruset under cykeln" ska hitta "ljudet av grus under cykeldäck". Det kräver semantisk sökning, inte bara matchning av ord.

### Rekommendationer

Den som läser flera recensioner i samma stil eller kategori får förslag på fler. Underlaget är taggar, varianter och vad andra med liknande smak läser.

### Namn, kategorier och dubbletter (beslutat 9 december 2026)

- **Namnet är den som skapar sakens.** "Känslan av att somna på soffan" får heta så. Ingen döper om en sak för att den ska passa in, bara vid rena fel (stavfel, kränkande). Kontrollrummet sköter det.
- **Liten städning när namnet sparas:** stor bokstav först, automatiskt. Rättstavning ges bara som förslag ord för ord, och användaren väljer själv, så att påhittade ord och dialektala varianter med en poäng får stå kvar. Hur förslagen tas fram (webbläsarens stavningskontroll, en svensk ordlista eller AI) avgörs när skrivläget byggs.
- **Hjälpa till, inte göra om.** Systemet påpekar och föreslår, men ändrar aldrig något synligt utan att användaren valt det. Ser ett namn ut som ett slarvfel visas en fråga innan något sparas, till exempel "Namnet slutar med ett citattecken som saknar sin partner. Menade du tider?", med valen att använda förslaget eller spara som det skrevs. Det gäller citattecken eller parenteser utan partner, punkt eller komma sist och namn med bara versaler. Frågetecken och utropstecken påpekas inte. Det enda som ändras utan fråga är det som inte syns: mellanslag i kanterna och flera mellanslag i rad. Senare kommer "Menar du …?" för namn som nästan krockar (delen `sok`) och stavningsförslag (skrivläget).
- **Taggar sparas med små bokstäver** ("jobbigt", "mysigt"). Hur de visas kan designen bestämma senare.
- **Trädet växer underifrån.** En ny sak kan ligga direkt under ett huvudfack. En mellannivå, till exempel *Sova* under *Känslor och tillstånd*, föreslås först när minst tre saker passar i den, och högst fyra nivåer under ett huvudfack. En mellannivå är också en sak som går att recensera.
- **Sök först.** Man söker efter det man vill skriva om. Söket letar på betydelse och stavning i namn och alias och visar "Finns det redan här?" innan en ny sak skapas.
- **Kategorin är förvald.** När saken är ny kommer man till skrivläget med en primär förälder förvald av systemet. Man kan byta:
  - Väljer man en av de föräldrar systemet redan föreslagit (till exempel *Soffa* i stället för *Sova*) går det igenom direkt. Det valda blir primär förälder och det andra en extra förälder.
  - Väljer man något systemet inte alls kopplat till saken får saken status `granskas` och publiceras först när Anton godkänt.
- **Möjliga dubbletter väntar.** Visade söket en sak som liknar och användaren skapar en ny ändå, sparas den med status `granskas` och flaggan "Dubbelkolla" i kontrollrummet. Den publiceras först efter koll. Anton slår ihop (den nya blir alias och recensionerna flyttas) eller släpper fram den som egen sak.
- **Sammanslagning** (vad som händer med recensioner, betyg och adresser) har ingen spec än. Den skrivs i `kontrollrum` eller `omdomen`.

## Regler och moderering

Reglerna är få och enkla: betyg 1–5, en recension per sak och person, och roller men aldrig privatpersoner.

- **Betyg 1–5.** Klassiskt och lätt att känna i magen. Skillnaden mellan 6 och 7 av 10 vet ingen vad den betyder.
- **En recension per sak och person.** Den går att uppdatera. Vill man säga något nytt om en specifik situation skapar man en variant i stället, till exempel "måndagar på semestern".
- **Roller, inte personer.** Storasyster, morbror och cyklisten går bra. Namngivna privatpersoner går inte.
- **Bilder.** Huvudbilden väljs genom demokratisk röstning, i stil med Wikipedia. Ingen tävling, utan "den här bilden fångar saken bäst".

### Konto

Alla kan läsa utan konto. Konto rekommenderas för den som vill ha personliga rekommendationer och krävs för att skriva recensioner. Det är recensionerna som står i centrum, inte vem som skrev dem. Man kan följa någon, men profilen är ingen identitet.

### Det här hör inte hemma här

Sajten står för lekfullhet och igenkänning, inte för åsikter med en agenda. Andra sajter får ta de striderna.

- Ingen politik. Inga partier, partiledare eller politiska sakfrågor.
- Inget rasistiskt, nazistiskt eller diskriminerande innehåll.
- Inget som är skrivet för att kränka någon.

### Kända personer

Kända personer får recenseras om de är tillräckligt kända för att räknas som allmängods. Politiker omfattas inte, enligt regeln ovan. Gränsen är inte satt. Förslag: personen ska ha en artikel på Wikipedia, vilket är lättare att kontrollera och svårare att manipulera än antal följare.

### Bilder och ansvar

Bilder kontrolleras inte i förväg, i samma anda som profilbilderna på 2000-talet. Det behövs ändå en tydlig väg för att anmäla en bild och få den borttagen, eftersom den som driver sajten kan ha ett ansvar för innehåll som användarna lägger upp. Ansvaret behöver kontrolleras.

### Integritet

Sajten sparar så lite som möjligt: en e-postadress för kontakt och det som behövs för rekommendationer. En kort integritetspolicy och möjlighet att radera sitt konto behövs ändå.

### AI:s roll

AI ordnar, men skapar aldrig. Allt innehåll skrivs av människor.

- AI får: föreslå kategorier, föräldrar och taggar, hitta dubbletter, länka liknande saker, driva sök och moderera.
- AI får inte: skriva eller föreslå recensioner, rubriker, beskrivningar eller annan text.

### Nivåer och legender

Recensenter får nivåer, så att det går att bli en legend. Erkännande ska kunna komma från olika håll, inte bara från dem som skriver vackrast.

- **Fint skrivet:** för recensioner som är välformulerade.
- **Känner igen mig:** för recensioner som är enkla men träffar rätt.
- **Trogen recensent:** för dem som recenserar mycket och regelbundet.

Nivåerna styr också vad man får göra, till exempel rösta på bilder och hjälpa till med moderering. Exakta trösklar sätts när det finns verklig aktivitet att utgå från.

### Märken

Märken belönar trogna skribenter och gör det roligt att utforska. Fler märken går att fortsätta med tiden, och några är hemliga.

| Märke | Hur man får det |
| --- | --- |
| Nattuggla | 20 recensioner skrivna efter midnatt |
| Först på plats | Först att recensera 10 saker |
| Ljudsamlare | 25 recensioner i Sinnesintryck (motsvarande märke finns för varje huvudfack) |
| Ordkrigare | Vunnit 3 ordbattles, räknat på reaktioner |
| Igenkänd | Fått 1 000 "känner igen mig" |
| Hemliga märken | Hittas om man vet var, till exempel genom att recensera en viss udda sak |

Märkena visas på profilen som en samling med "5 av 24". Längd i sig belönas aldrig, bara det andra reagerar på och det man faktiskt gör.

### Egen yta i tre lager

Varje recensent kan bygga sin egen sida. Friheten ökar i lager, och det sista lagret låses upp med nivå.

1. **Snabbt.** Välj en färg eller en bild, så räknar sidan fram en hel palett som hänger ihop, på samma sätt som dynamic color i Material Design 3. Plus rubriktypsnitt ur ett bibliotek på cirka 60, sidans låt och presentation.
2. **Pyssel.** Tapet och mönster, ramar, avdelare, rubrikbild, klistermärken och gifar som dras fritt runt innehållet, 88×31-knappar, besöksräknare, rullande text samt ordning och form på rutorna.
3. **Fri kod.** Egen CSS, som på Spacehey och Neocities. Låses upp på nivån Trogen. Koden filtreras så att bara ofarliga egenskaper släpps igenom och allt stannar inom den egna ytan.

Regler som alltid gäller:

- Sajtens meny, sök och anmälningsknappar går aldrig att ändra eller täcka över.
- Recensionstexterna ligger alltid i en läsbar zon. Kontrasten justeras automatiskt.
- Besökare kan alltid välja "Visa utan stil".
- Låten spelas bara när besökaren trycker.
- Fri kod byggs sist, eftersom den kräver mest teknik och säkerhetsarbete.

### Betyg, recensioner och svar

Man kan betygsätta utan att skriva en hel recension, men en recension kräver att man tar sig tid. Diskussion sker genom svarsrecensioner, inte kommentarer.

- **Två handlingar på saksidan.** Sätt ett betyg med minst 140 tecken text, eller skriv en hel recension med rubrik och längre text.
- **Ingen uppmaning att nöja sig med lite.** Skrivfälten är stora och ställer frågor som bjuder in till att berätta mer.
- **Svara med egen recension.** Under varje recension finns en knapp för att svara. Svaret är en riktig recension med eget betyg, märkt "Svar till @namn, som gav 1 av 5". En åsiktsskillnad blir två recensioner av samma sak, och båda räknas in i snittet.
- **Inga fria kommentarer.** De riskerar att bli debatt och kräver mycket moderering. Det sociala pratet sker i gästböckerna på profilerna. Kommentarer kan läggas till senare om de saknas.

### Topplistor och rang

Topplistorna rangordnar saker, aldrig personer, och bygger på viktat betyg.

- **Viktat betyg.** Högt betyg från många väger tyngre än högt betyg från få. 4,9 från sex personer slår inte 4,7 från 300. Förklaringen står öppet på sidan.
- **Listor:** bäst, sämst, mest oense (störst spridning), mest recenserade och trendande.
- **Rangmärken** som "TOPP 1 % MEST RECENSERADE", "SÄMST I TIDER" och "#47 av 412 i Tider" syns på saksidan och i listor.
- **Duell.** Startsidan har en daglig fråga, till exempel "Vilken är värst, måndag eller söndagskväll?". Resultatet visas när man själv har röstat.

### Moderering i tre steg

1. AI-agenter granskar allt som publiceras.
2. Användare kan flagga innehåll.
3. Flaggat innehåll som AI är osäker på går till betrodda användare.

## Plattform och verktyg

Förslaget är ett eget bygge med Claude Code, inte WordPress. Beslutet är inte låst.

**Varför eget bygge:** WordPress är byggt kring inlägg och sidor. Här är kärnan saker som vem som helst skapar, varianter, röstning på bilder, profiler och gästböcker. Det skulle kräva många tillägg som inte är gjorda för varandra.

**Nackdel:** allt underhåll ligger på oss.

| Fas | Verktyg |
| --- | --- |
| Idé och struktur | Miro, Claude Docs, skills för spec och utfrågning |
| Design | Figma, Adobe (typsnitt), skills för designgranskning och tillgänglighet |
| Innehåll | Skill för UX-copy, redaktionella startrecensioner |
| Kod | Claude Code, GitHub, skills för planering och stegvis bygge |
| Backend (förslag) | Supabase: inloggning, databas, bildlagring och semantisk sökning |
| Lansering | SEO-skills nära lansering |

Priser och gratisnivåer för Supabase och hosting behöver kontrolleras innan beslut.

## Visuell riktning (inspiration till designfasen)

Retro möter nytt: 2000-talets communities kombinerat med Google Material Design 3. Lekfullt och med kärlek till internet, inte optimerat till döds.

- **Referenser:** Helgon, Skunk, Lunarstorm, Stajlplejs, Hamsterpaj, Myspace och Spacehey (som lever i dag).
- **Känsla:** man stannar länge och skriver mycket, i stället för många mikrointeraktioner. Forumkänsla.
- **Att ta med:** faktarutor på profilen (medlem sedan, senast inne, besökare), "31 inne just nu", gästböcker, rutor med färgad rubrikrad, täta listor och flikrader.
- **Egen yta:** som på Myspace och Skunk kan varje recensent styla sin sida: tema, färger, typsnitt, bakgrund och en låt. Friheten ökar i tre lager, från snabba val till fri kod. Se avsnittet Egen yta i tre lager. Låten spelas bara när besökaren trycker.
- **Att undvika:** kommentarstrådar där folk grälar, som på Helgon. Svarsrecensioner löser det.

## Öppna frågor och nästa steg

Strukturen står. Det som återstår att bestämma är främst namn, inloggning och hur sajten fylls innan lansering.

- [ ] Vad heter sajten, och vilken domän går att få? Bestäms senare.
- [ ] Finslipa namnen på de elva huvudfacken.
- [ ] Var går gränsen för kända personer? Wikipedia-artikel som utgångspunkt.
- [ ] Bildröstningen: skissa och prova i en prototyp innan modellen bestäms.
- [ ] Hur ser den typografiska bilden ut när en sak saknar foto?
- [ ] Juridik: lagen om elektroniska anslagstavlor, DSA och GDPR behöver kontrolleras.
- [ ] Nästa steg: klickbar prototyp av saksidan och skriv-flödet.
