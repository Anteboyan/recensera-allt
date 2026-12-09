"use server";

import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";

import { dbErrorMessage, isSlugConflict } from "./fel";
import { slugCandidate, validateSak, validateStatus } from "./validering";

export type FormState = { fel: string | null };

// Hur många gånger vi provar -2, -3 innan vi ger upp.
const MAX_SLUG_ATTEMPTS = 50;

export async function createSak(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const result = validateSak({
    namn: formData.get("namn"),
    beskrivning: formData.get("beskrivning"),
  });
  if (!result.ok) return { fel: result.fel };

  const supabase = await createClient();
  const base = slugify(result.data.namn);

  for (let attempt = 1; attempt <= MAX_SLUG_ATTEMPTS; attempt++) {
    const { error } = await supabase
      .from("saker")
      .insert({ ...result.data, slug: slugCandidate(base, attempt) });
    if (!error) redirect("/kontrollrum/saker");
    if (!isSlugConflict(error)) {
      if (!error.code?.startsWith("23")) console.error("Kunde inte skapa sak:", error);
      return { fel: dbErrorMessage(error, result.data.namn) };
    }
  }
  return { fel: "Något gick fel. Försök igen." };
}

// Sluggen ändras inte vid namnbyte (specs/sakregister.md).
export async function updateSak(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const result = validateSak({
    namn: formData.get("namn"),
    beskrivning: formData.get("beskrivning"),
  });
  if (!result.ok) return { fel: result.fel };
  const status = validateStatus(formData.get("status"));
  if (!status) return { fel: "Välj en status." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saker")
    .update({ ...result.data, status })
    .eq("id", id)
    .select("id");
  if (error) {
    if (!error.code?.startsWith("23")) console.error("Kunde inte ändra sak:", error);
    return { fel: dbErrorMessage(error, result.data.namn) };
  }
  if (!data?.length) return { fel: "Saken finns inte längre." };
  redirect("/kontrollrum/saker");
}

export async function hideSak(id: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("saker").update({ status: "dold" }).eq("id", id);
  if (error) {
    console.error("Kunde inte dölja sak:", error);
    throw new Error("Kunde inte dölja saken.");
  }
  redirect("/kontrollrum/saker");
}
