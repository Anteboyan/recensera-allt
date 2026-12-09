// Hjälper till med slarvfel i namn, utan att ändra något själv (docs/kravspec.md,
// "Hjälpa till, inte göra om"). Ger en orsak och ett förslag som användaren
// kan välja, eller null om namnet ser ut som det ska.

export type Namnforslag = { orsak: string; forslag: string };

type Alternativ = { subjekt?: string; versaler?: boolean };

const DUBBLA = '"“”„«»';
const ENKLA = "'‘’";

type Fel = { orsak: string; namn: string };

function count(namn: string, tecken: string): number {
  return [...namn].filter((t) => tecken.includes(t)).length;
}

// Ett tecken i kanten som saknar partner, till exempel tider" eller (måndag.
function unpaired(namn: string): Fel | null {
  const grupper = [
    { tecken: DUBBLA, ord: "ett citattecken", udda: count(namn, DUBBLA) % 2 === 1 },
    { tecken: ENKLA, ord: "ett citattecken", udda: count(namn, ENKLA) % 2 === 1 },
  ];
  for (const { tecken, ord, udda } of grupper) {
    if (!udda) continue;
    if (tecken.includes(namn.at(-1) ?? ""))
      return { orsak: `slutar med ${ord}`, namn: namn.slice(0, -1) };
    if (tecken.includes(namn[0])) return { orsak: `börjar med ${ord}`, namn: namn.slice(1) };
  }
  const oppna = count(namn, "(");
  const stang = count(namn, ")");
  if (stang > oppna && namn.endsWith(")")) {
    return { orsak: "slutar med en parentes", namn: namn.slice(0, -1) };
  }
  if (oppna > stang && namn.startsWith("(")) {
    return { orsak: "börjar med en parentes", namn: namn.slice(1) };
  }
  return null;
}

function trailing(namn: string): Fel | null {
  if (/[^.]\.$/.test(namn)) return { orsak: "slutar med en punkt", namn: namn.slice(0, -1) };
  if (namn.endsWith(",")) return { orsak: "slutar med ett komma", namn: namn.slice(0, -1) };
  return null;
}

function shouting(namn: string): Fel | null {
  const bokstaver = namn.match(/\p{L}/gu) ?? [];
  if (bokstaver.length < 2) return null;
  if (namn !== namn.toLocaleUpperCase("sv") || namn === namn.toLocaleLowerCase("sv")) return null;
  const sma = namn.toLocaleLowerCase("sv");
  return {
    orsak: "är skrivet med bara versaler",
    namn: sma.charAt(0).toLocaleUpperCase("sv") + sma.slice(1),
  };
}

export function granskaNamn(namn: string, alternativ: Alternativ = {}): Namnforslag | null {
  const { subjekt = "Namnet", versaler = true } = alternativ;
  const kontroller = versaler ? [unpaired, trailing, shouting] : [unpaired, trailing];

  let forslag = namn.trim();
  let forsta: string | null = null;
  // Rätta tills inget mer hittas. Varje steg tar bort ett tecken eller byter
  // skiftläge, så det tar slut.
  for (let varv = 0; varv < 20; varv++) {
    const fel = kontroller.map((kontroll) => kontroll(forslag)).find((f) => f !== null);
    if (!fel) break;
    forsta ??= fel.orsak;
    forslag = fel.namn.trim();
  }

  if (!forsta || !forslag) return null;
  const partner = /citattecken|parentes/.test(forsta) ? " som saknar sin partner" : "";
  return {
    orsak: `${subjekt} ${forsta}${partner}.`,
    forslag,
  };
}

export type Fraga = Namnforslag;

// Formulären skickar val=forslag (använd förslaget, i fältet forslag) eller
// val=behall (spara som det skrevs). Annars granskas namnet först.
export function readName(formData: FormData, falt: string): { namn: unknown; bekraftat: boolean } {
  const val = formData.get("val");
  if (val === "forslag") return { namn: formData.get("forslag"), bekraftat: true };
  return { namn: formData.get(falt), bekraftat: val === "behall" };
}
