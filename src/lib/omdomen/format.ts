// Visning av saksiffror och omdömen. Talen lagras oavrundade i databasen och
// avrundas till en decimal först här. Det viktade betyget visas aldrig.
import type { Database } from "@/lib/supabase/types";

type RecensionStatus = Database["public"]["Enums"]["recension_status"];

const EN_DECIMAL = new Intl.NumberFormat("sv-SE", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatSnitt(snitt: number): string {
  return EN_DECIMAL.format(snitt); // 3 blir "3,0"
}

// Spridningen är tom i databasen när det finns färre än två omdömen.
export function formatSpridning(spridning: number | null): string {
  return spridning === null ? "kräver minst 2 omdömen" : EN_DECIMAL.format(spridning);
}

const STATUS_NAMN: Record<RecensionStatus, string> = {
  synlig: "Synlig",
  granskas: "Granskas",
  dold: "Dold",
};

export function statusNamn(status: RecensionStatus): string {
  return STATUS_NAMN[status];
}
