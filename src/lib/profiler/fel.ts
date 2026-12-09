// Översätter fel från databasen för profiler till svenska.
// Regelnamnen kommer från migreringen för profiler.
import { type DbError, GENERIC, NO_PERMISSION, violates } from "@/lib/db-fel";

export function profilErrorMessage(error: DbError): string {
  if (violates(error, "23505", "profiler_smeknamn_unik")) return "Smeknamnet är redan taget.";
  if (violates(error, "23514", "profiler_smeknamn_langd")) {
    return "Smeknamnet behöver vara 2–30 tecken.";
  }
  if (error.code === "42501") return NO_PERMISSION;
  return GENERIC;
}
