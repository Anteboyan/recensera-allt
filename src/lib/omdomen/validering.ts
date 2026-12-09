// Validering av omdömesformuläret. Databasen har samma regler (betyg 1–5,
// text 140–10 000 tecken och rubrik högst 120 efter trim), det här ger bara
// snällare meddelanden innan något skickas.
import { antalTecken } from "@/lib/tecken";
import type { Database } from "@/lib/supabase/types";

export type OmdomeStatus = Database["public"]["Enums"]["recension_status"];

export const TEXT_MIN = 140;
export const TEXT_MAX = 10_000;
export const RUBRIK_MAX = 120;
export const BETYG = [1, 2, 3, 4, 5] as const;

export type OmdomeFalt = { betyg: number; rubrik: string | null; text: string };

export type OmdomeValidering = { ok: true; data: OmdomeFalt } | { ok: false; fel: string };

function clean(value: unknown): string {
  // NFC: Å ska vara ett tecken, även om det klistrats in som A plus ring.
  return typeof value === "string" ? value.normalize("NFC").trim() : "";
}

const TAL = new Intl.NumberFormat("sv-SE");

export function validateOmdome(input: {
  betyg: unknown;
  rubrik: unknown;
  text: unknown;
}): OmdomeValidering {
  const betyg =
    typeof input.betyg === "string" && /^[1-5]$/.test(input.betyg) ? Number(input.betyg) : 0;
  if (!betyg) return { ok: false, fel: "Välj ett betyg från 1 till 5." };

  const rubrik = clean(input.rubrik) || null;
  if (rubrik && antalTecken(rubrik) > RUBRIK_MAX) {
    return { ok: false, fel: `Rubriken får vara högst ${RUBRIK_MAX} tecken.` };
  }

  const text = clean(input.text);
  const langd = antalTecken(text);
  if (langd < TEXT_MIN) return { ok: false, fel: `Texten behöver vara minst ${TEXT_MIN} tecken.` };
  if (langd > TEXT_MAX) {
    return { ok: false, fel: `Texten får vara högst ${TAL.format(TEXT_MAX)} tecken.` };
  }

  return { ok: true, data: { betyg, rubrik, text } };
}

// Teckenräknaren under textfältet. Säger hur många tecken som saknas eller är
// för många, och inget när texten håller måttet.
export function teckenKvar(text: string): string | null {
  const langd = antalTecken(text.normalize("NFC").trim());
  if (langd < TEXT_MIN) return `${TEXT_MIN - langd} tecken kvar till ${TEXT_MIN}`;
  if (langd > TEXT_MAX) return `${TAL.format(langd - TEXT_MAX)} tecken för mycket`;
  return null;
}
