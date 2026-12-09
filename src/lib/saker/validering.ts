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

// Det som inte syns ändras utan fråga: mellanslag i kanterna och flera i rad.
function cleanName(value: unknown): string {
  return text(value).normalize("NFC").replace(/\s+/g, " ").trim();
}

export function validateSak(input: { namn: unknown; beskrivning: unknown }): SakValidering {
  // NFC: Å ska vara ett tecken, även om det klistrats in som A plus ring.
  const namn = cleanName(input.namn);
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

export type NamnValidering = { ok: true; namn: string } | { ok: false; fel: string };

// Alias: ett namn som inte är tomt. Det behöver ingen slug.
export function validateAlias(value: unknown): NamnValidering {
  const namn = cleanName(value);
  if (!namn) return { ok: false, fel: "Skriv ett alias." };
  return { ok: true, namn };
}

// Tagg: sparas med små bokstäver och behöver, som en sak, gå att göra en adress av.
export function validateTagg(value: unknown): NamnValidering {
  const namn = cleanName(value).toLocaleLowerCase("sv");
  if (!namn) return { ok: false, fel: "Skriv en tagg." };
  if (!slugify(namn)) {
    return { ok: false, fel: "Taggen måste innehålla minst en bokstav (a–ö) eller siffra." };
  }
  return { ok: true, namn };
}

// Samma jämförelse som databasens unika regler: utan skiftläge och kantmellanslag.
export function sammaNamn(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase("sv") === b.trim().toLocaleLowerCase("sv");
}
