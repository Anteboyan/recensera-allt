"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { omdomeErrorMessage } from "./fel";
import { validateOmdome } from "./validering";

// varden: det som skickades, så att formuläret kan visa det igen efter ett fel.
export type OmdomeState = {
  fel: string | null;
  sparat?: boolean;
  varden?: { betyg: string; rubrik: string; text: string };
};

function sentValues(formData: FormData) {
  const text = (value: FormDataEntryValue | null) => (typeof value === "string" ? value : "");
  return {
    betyg: text(formData.get("betyg")),
    rubrik: text(formData.get("rubrik")),
    text: text(formData.get("text")),
  };
}

// Skriver ett nytt omdöme eller ändrar den inloggades befintliga om saken.
// Uppslaget görs här och inte i formuläret, så att formuläret fungerar även
// efter första sparningen. profil_id sätts av databasen till den inloggade.
// Reglerna i databasen gäller alla inloggade; requireAdmin() gäller kontrollrummet.
export async function saveOmdome(
  sak: { id: string; namn: string },
  _prev: OmdomeState,
  formData: FormData,
): Promise<OmdomeState> {
  const claims = await requireAdmin();
  const varden = sentValues(formData);
  const result = validateOmdome(varden);
  if (!result.ok) return { fel: result.fel, varden };

  const supabase = await createClient();
  const { data: finns, error: lasfel } = await supabase
    .from("recensioner")
    .select("id")
    .eq("sak_id", sak.id)
    .eq("profil_id", claims.sub)
    .maybeSingle();
  if (lasfel) {
    console.error("Kunde inte läsa omdöme:", lasfel);
    return { fel: omdomeErrorMessage(lasfel, sak.namn), varden };
  }

  const { data, error } = finns
    ? await supabase.from("recensioner").update(result.data).eq("id", finns.id).select("id")
    : await supabase
        .from("recensioner")
        .insert({ ...result.data, sak_id: sak.id })
        .select("id");
  if (error) {
    if (!error.code?.startsWith("23")) console.error("Kunde inte spara omdöme:", error);
    return { fel: omdomeErrorMessage(error, sak.namn), varden };
  }
  if (!data?.length) return { fel: "Omdömet finns inte längre.", varden };

  revalidatePath(`/kontrollrum/saker/${sak.id}`);
  return {
    fel: null,
    sparat: true,
    varden: { ...varden, rubrik: result.data.rubrik ?? "", text: result.data.text },
  };
}

// "Dölj omdömet" och "Visa igen". Inget raderas.
export async function setOmdomeSynligt(
  sakId: string,
  omdomeId: string,
  synligt: boolean,
): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("recensioner")
    .update({ status: synligt ? "synlig" : "dold" })
    .eq("id", omdomeId);
  if (error) {
    console.error("Kunde inte ändra omdömets status:", error);
    throw new Error("Kunde inte ändra omdömet.");
  }
  revalidatePath(`/kontrollrum/saker/${sakId}`);
}
