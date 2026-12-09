// Översätter fel från databasen till svenska meddelanden i kontrollrummet.
// Regelnamnen kommer från migreringarna och testas i supabase/tests/.

export type DbError = { code?: string; message?: string };

const NO_PERMISSION = "Du har inte behörighet att göra det här.";
const GENERIC = "Något gick fel. Försök igen.";

function violates(error: DbError, code: string, constraint: string): boolean {
  return error.code === code && (error.message ?? "").includes(`"${constraint}"`);
}

export function isSlugConflict(error: DbError): boolean {
  return violates(error, "23505", "saker_slug_unik");
}

export function isTaggSlugConflict(error: DbError): boolean {
  return violates(error, "23505", "taggar_slug_unik");
}

export function dbErrorMessage(error: DbError, namn: string): string {
  if (violates(error, "23505", "saker_namn_unik")) {
    return `Det finns redan en sak som heter ${namn}.`;
  }
  // Triggern stoppa_namnkrock i migreringen för alias.
  if (violates(error, "23505", "sak_namn_krockar_med_alias")) {
    return `Det finns redan ett alias som heter ${namn}.`;
  }
  if (violates(error, "23514", "saker_namn_inte_tomt")) return "Skriv ett namn.";
  if (error.code === "42501") return NO_PERMISSION;
  return GENERIC;
}

export function aliasErrorMessage(error: DbError, namn: string): string {
  if (violates(error, "23505", "alias_namn_unik")) {
    return `Det finns redan ett alias som heter ${namn}.`;
  }
  if (violates(error, "23505", "alias_namn_krockar_med_sak")) {
    return `Det finns redan en sak som heter ${namn}.`;
  }
  if (violates(error, "23514", "alias_namn_inte_tomt")) return "Skriv ett alias.";
  if (error.code === "42501") return NO_PERMISSION;
  return GENERIC;
}

// Regelnamnen kommer från migreringarna för sak_relationer och trädfunktionerna.
export function relationErrorMessage(
  error: DbError,
  { barn, foralder }: { barn: string; foralder: string },
): string {
  if (violates(error, "23514", "sak_relationer_cykel")) {
    return `${foralder} ligger redan under ${barn}, så kopplingen skulle bli en cirkel.`;
  }
  if (violates(error, "23514", "sak_relationer_inte_egen_foralder")) {
    return "En sak kan inte vara sin egen förälder.";
  }
  if (violates(error, "23514", "sak_relationer_toppkategori")) {
    return `${barn} är en toppkategori och kan inte ha någon förälder.`;
  }
  if (violates(error, "23514", "sak_relationer_minst_en_primar")) {
    return "Välj en annan primär förälder innan du tar bort den här.";
  }
  if (violates(error, "23505", "sak_relationer_en_primar")) {
    return `${barn} har redan en primär förälder.`;
  }
  if (violates(error, "23505", "sak_relationer_par_unik")) {
    return `${foralder} är redan förälder till ${barn}.`;
  }
  if (violates(error, "P0002", "sak_relationer_finns_inte")) {
    return `${foralder} är inte längre förälder till ${barn}.`;
  }
  if (error.code === "23503") return "Saken finns inte längre.";
  if (error.code === "42501") return NO_PERMISSION;
  return GENERIC;
}

export function taggErrorMessage(error: DbError, namn: string): string {
  if (violates(error, "23505", "taggar_namn_unik")) {
    return `Det finns redan en tagg som heter ${namn}.`;
  }
  if (violates(error, "23505", "sak_taggar_par_unik")) return `Saken har redan taggen ${namn}.`;
  if (violates(error, "23514", "taggar_namn_inte_tomt")) return "Skriv en tagg.";
  if (error.code === "42501") return NO_PERMISSION;
  return GENERIC;
}
