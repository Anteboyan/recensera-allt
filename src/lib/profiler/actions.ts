"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { profilErrorMessage } from "./fel";
import { validateSmeknamn } from "./validering";

export type ProfilState = { fel: string | null; sparat?: boolean; smeknamn?: string };

// Skapar profilen första gången och ändrar smeknamnet sedan. Reglerna i databasen
// gäller alla inloggade och deras egen rad; requireAdmin() gäller kontrollrummet.
// Ingen upsert: den skulle försöka skriva id, som bara går att sätta vid insert.
export async function saveProfil(_prev: ProfilState, formData: FormData): Promise<ProfilState> {
  const claims = await requireAdmin();
  const skickat = formData.get("smeknamn");
  const result = validateSmeknamn(skickat);
  if (!result.ok) {
    return { fel: result.fel, smeknamn: typeof skickat === "string" ? skickat : "" };
  }

  const supabase = await createClient();
  const { data: finns, error: lasfel } = await supabase
    .from("profiler")
    .select("id")
    .eq("id", claims.sub)
    .maybeSingle();
  if (lasfel) {
    console.error("Kunde inte läsa profil:", lasfel);
    return { fel: profilErrorMessage(lasfel), smeknamn: result.smeknamn };
  }

  const { error } = finns
    ? await supabase.from("profiler").update({ smeknamn: result.smeknamn }).eq("id", claims.sub)
    : await supabase.from("profiler").insert({ id: claims.sub, smeknamn: result.smeknamn });
  if (error) {
    if (!error.code?.startsWith("23")) console.error("Kunde inte spara profil:", error);
    return { fel: profilErrorMessage(error), smeknamn: result.smeknamn };
  }

  revalidatePath("/kontrollrum", "layout");
  return { fel: null, sparat: true, smeknamn: result.smeknamn };
}
