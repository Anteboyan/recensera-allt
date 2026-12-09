// Översätter fel från databasen till svenska meddelanden i kontrollrummet.
// Regelnamnen kommer från migreringen för saker och testas i supabase/tests/saker.test.sql.

export type DbError = { code?: string; message?: string };

function violates(error: DbError, code: string, constraint: string): boolean {
  return error.code === code && (error.message ?? "").includes(`"${constraint}"`);
}

export function isSlugConflict(error: DbError): boolean {
  return violates(error, "23505", "saker_slug_unik");
}

export function dbErrorMessage(error: DbError, namn: string): string {
  if (violates(error, "23505", "saker_namn_unik")) {
    return `Det finns redan en sak som heter ${namn}.`;
  }
  if (violates(error, "23514", "saker_namn_inte_tomt")) return "Skriv ett namn.";
  if (error.code === "42501") return "Du har inte behörighet att göra det här.";
  return "Något gick fel. Försök igen.";
}
