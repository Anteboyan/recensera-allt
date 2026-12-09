// Gemensamt för översättningen av databasfel till svenska i kontrollrummet.
// Regelnamnen kommer från migreringarna och testas i supabase/tests/.

export type DbError = { code?: string; message?: string };

export const NO_PERMISSION = "Du har inte behörighet att göra det här.";
export const GENERIC = "Något gick fel. Försök igen.";

// Sant om felet har koden och nämner regeln (constraint) vid namn.
export function violates(error: DbError, code: string, constraint: string): boolean {
  return error.code === code && (error.message ?? "").includes(`"${constraint}"`);
}
