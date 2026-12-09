"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";

import type { FormState } from "./actions";
import { aliasErrorMessage, isTaggSlugConflict, taggErrorMessage } from "./fel";
import { granskaNamn, readName } from "./namnhjalp";
import { sammaNamn, slugCandidate, validateAlias, validateTagg } from "./validering";

const MAX_SLUG_ATTEMPTS = 50;

function sakPath(sakId: string): string {
  return `/kontrollrum/saker/${sakId}`;
}

export async function addAlias(
  sakId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const { namn, bekraftat } = readName(formData, "alias");
  const result = validateAlias(namn);
  if (!result.ok) return { fel: result.fel };
  const fraga = bekraftat ? null : granskaNamn(result.namn, { subjekt: "Aliaset" });
  if (fraga) return { fel: null, fraga, varden: { namn: result.namn, beskrivning: "" } };

  const supabase = await createClient();
  const { error } = await supabase.from("alias").insert({ sak_id: sakId, namn: result.namn });
  if (error) {
    if (!error.code?.startsWith("23")) console.error("Kunde inte lägga till alias:", error);
    return { fel: aliasErrorMessage(error, result.namn) };
  }
  revalidatePath(sakPath(sakId));
  return { fel: null };
}

export async function removeAlias(sakId: string, aliasId: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("alias").delete().eq("id", aliasId).eq("sak_id", sakId);
  if (error) {
    console.error("Kunde inte ta bort alias:", error);
    throw new Error("Kunde inte ta bort aliaset.");
  }
  revalidatePath(sakPath(sakId));
}

// Finns en tagg med samma namn (utan hänsyn till skiftläge) används den,
// annars skapas en ny med slug enligt samma -2-regel som för saker.
export async function addTagg(
  sakId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const { namn, bekraftat } = readName(formData, "tagg");
  const result = validateTagg(namn);
  if (!result.ok) return { fel: result.fel };
  // Taggar sparas med små bokstäver, så versaler behöver inte påpekas.
  const fraga = bekraftat ? null : granskaNamn(result.namn, { subjekt: "Taggen", versaler: false });
  if (fraga) return { fel: null, fraga, varden: { namn: result.namn, beskrivning: "" } };

  const supabase = await createClient();
  const { data: taggar, error: listError } = await supabase.from("taggar").select("id, namn");
  if (listError) {
    console.error("Kunde inte hämta taggar:", listError);
    return { fel: "Något gick fel. Försök igen." };
  }

  let tagg = taggar.find((t) => sammaNamn(t.namn, result.namn));
  if (!tagg) {
    const base = slugify(result.namn);
    for (let attempt = 1; attempt <= MAX_SLUG_ATTEMPTS && !tagg; attempt++) {
      const { data, error } = await supabase
        .from("taggar")
        .insert({ namn: result.namn, slug: slugCandidate(base, attempt) })
        .select("id, namn")
        .single();
      if (data) tagg = data;
      else if (error && !isTaggSlugConflict(error)) {
        if (!error.code?.startsWith("23")) console.error("Kunde inte skapa tagg:", error);
        return { fel: taggErrorMessage(error, result.namn) };
      }
    }
    if (!tagg) return { fel: "Något gick fel. Försök igen." };
  }

  const { error } = await supabase.from("sak_taggar").insert({ sak_id: sakId, tagg_id: tagg.id });
  if (error) {
    if (!error.code?.startsWith("23")) console.error("Kunde inte tagga saken:", error);
    return { fel: taggErrorMessage(error, tagg.namn) };
  }
  revalidatePath(sakPath(sakId));
  return { fel: null };
}

export async function removeTagg(sakId: string, taggId: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("sak_taggar")
    .delete()
    .eq("sak_id", sakId)
    .eq("tagg_id", taggId);
  if (error) {
    console.error("Kunde inte ta bort taggen från saken:", error);
    throw new Error("Kunde inte ta bort taggen.");
  }
  revalidatePath(sakPath(sakId));
}
