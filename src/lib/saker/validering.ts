// Validering av formulären för saker. Databasen har samma regler (tomt namn,
// slugformat), det här ger bara snällare meddelanden innan något skickas.
import { slugify } from "@/lib/slug";
import type { Database } from "@/lib/supabase/types";

export type SakStatus = Database["public"]["Enums"]["sak_status"];

export const STATUSAR: readonly SakStatus[] = ["synlig", "granskas", "dold"];

export const STATUS_NAMN: Record<SakStatus, string> = {
  synlig: "Synlig",
  granskas: "Granskas",
  dold: "Dold",
};

export type SakFalt = { namn: string; beskrivning: string | null };

export type SakValidering = { ok: true; data: SakFalt } | { ok: false; fel: string };

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function validateSak(input: { namn: unknown; beskrivning: unknown }): SakValidering {
  // NFC: Å ska vara ett tecken, även om det klistrats in som A plus ring.
  const namn = text(input.namn).normalize("NFC").trim();
  if (!namn) return { ok: false, fel: "Skriv ett namn." };
  if (!slugify(namn)) {
    return { ok: false, fel: "Namnet måste innehålla minst en bokstav (a–ö) eller siffra." };
  }
  const beskrivning = text(input.beskrivning).normalize("NFC").trim() || null;
  return { ok: true, data: { namn, beskrivning } };
}

export function validateStatus(value: unknown): SakStatus | null {
  return STATUSAR.find((status) => status === value) ?? null;
}

// Första försöket använder sluggen som den är, sedan -2, -3 (specs/sakregister.md).
export function slugCandidate(base: string, attempt: number): string {
  return attempt === 1 ? base : `${base}-${attempt}`;
}
