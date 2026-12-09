// Översätter fel från databasen för omdömen till svenska.
// Regelnamnen kommer från migreringen för recensioner.
import { type DbError, GENERIC, NO_PERMISSION, violates } from "@/lib/db-fel";

export function omdomeErrorMessage(error: DbError, sak: string): string {
  if (violates(error, "23514", "recensioner_betyg")) return "Välj ett betyg från 1 till 5.";
  if (violates(error, "23514", "recensioner_text_langd")) {
    return "Texten behöver vara mellan 140 och 10\u00a0000 tecken.";
  }
  if (violates(error, "23514", "recensioner_rubrik")) {
    return "Rubriken behöver vara mellan 1 och 120 tecken.";
  }
  if (violates(error, "23505", "recensioner_sak_profil_unik")) {
    return `Du har redan skrivit ett omdöme om ${sak}.`;
  }
  if (violates(error, "23503", "recensioner_profil_id_fkey")) {
    return "Välj ett smeknamn i Min profil innan du skriver ett omdöme.";
  }
  if (violates(error, "23503", "recensioner_sak_id_fkey")) return "Saken finns inte längre.";
  if (error.code === "42501") return NO_PERMISSION;
  return GENERIC;
}
