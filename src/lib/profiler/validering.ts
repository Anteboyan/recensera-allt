// Validering av smeknamnet. Databasen har samma regler (2–30 tecken efter trim,
// unikt utan skiftläge), det här ger bara snällare meddelanden innan något skickas.
import { antalTecken } from "@/lib/tecken";

export const SMEKNAMN_MIN = 2;
export const SMEKNAMN_MAX = 30;

export type SmeknamnValidering = { ok: true; smeknamn: string } | { ok: false; fel: string };

export function validateSmeknamn(value: unknown): SmeknamnValidering {
  // NFC: Å ska vara ett tecken, även om det klistrats in som A plus ring.
  const text = typeof value === "string" ? value : "";
  const smeknamn = text.normalize("NFC").replace(/\s+/g, " ").trim();
  const langd = antalTecken(smeknamn);
  if (langd < SMEKNAMN_MIN) {
    return { ok: false, fel: `Smeknamnet behöver vara minst ${SMEKNAMN_MIN} tecken.` };
  }
  if (langd > SMEKNAMN_MAX) {
    return { ok: false, fel: `Smeknamnet får vara högst ${SMEKNAMN_MAX} tecken.` };
  }
  return { ok: true, smeknamn };
}
