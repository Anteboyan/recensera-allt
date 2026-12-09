"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import type { FormState } from "./actions";
import { relationErrorMessage } from "./fel";
import { sammaNamn } from "./validering";

type RelationTyp = "underart" | "variant";

function sakPath(sakId: string): string {
  return `/kontrollrum/saker/${sakId}`;
}

function readTyp(value: FormDataEntryValue | null): RelationTyp | null {
  return value === "underart" || value === "variant" ? value : null;
}

// Föräldern letas upp på exakt namn (utan skiftläge och kantmellanslag, som
// databasens unika regel). Ingen gissning: finns namnet inte blir det ett fel.
export async function addForalder(
  sakId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const skrivet = formData.get("foralder");
  const namn = typeof skrivet === "string" ? skrivet.trim().replace(/\s+/g, " ") : "";
  const varden = { namn, beskrivning: "" };
  if (!namn) return { fel: "Skriv namnet på en sak.", varden };
  const typ = readTyp(formData.get("typ"));
  if (!typ) return { fel: "Välj en typ.", varden };
  const primar = formData.get("primar") === "on";

  const supabase = await createClient();
  const { data: saker, error: listError } = await supabase
    .from("saker")
    .select("id, namn, toppkategori");
  if (listError) {
    console.error("Kunde inte hämta saker:", listError);
    return { fel: "Något gick fel. Försök igen.", varden };
  }

  const barn = saker.find((sak) => sak.id === sakId);
  if (!barn) return { fel: "Saken finns inte längre.", varden };
  if (barn.toppkategori) {
    return { fel: `${barn.namn} är en toppkategori och kan inte ha någon förälder.`, varden };
  }
  const foralder = saker.find((sak) => sammaNamn(sak.namn, namn));
  if (!foralder) return { fel: `Det finns ingen sak som heter ${namn}.`, varden };
  if (foralder.id === sakId) return { fel: "En sak kan inte vara sin egen förälder.", varden };

  const { error } = await supabase.rpc("koppla_foralder", {
    barn: sakId,
    foralder: foralder.id,
    typ,
    primar,
  });
  if (error) {
    if (!/^(23|P0002|42501)/.test(error.code ?? "")) {
      console.error("Kunde inte koppla förälder:", error);
    }
    return {
      fel: relationErrorMessage(error, { barn: barn.namn, foralder: foralder.namn }),
      varden,
    };
  }
  revalidatePath(sakPath(sakId));
  revalidatePath(sakPath(foralder.id));
  return { fel: null };
}

// Namnen används bara i felmeddelandet.
export async function bytPrimar(
  sakId: string,
  foralderId: string,
  namn: { barn: string; foralder: string },
): Promise<FormState> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("byt_primar_foralder", {
    barn: sakId,
    foralder: foralderId,
  });
  if (error) {
    if (!/^(23|P0002|42501)/.test(error.code ?? "")) {
      console.error("Kunde inte byta primär förälder:", error);
    }
    return { fel: relationErrorMessage(error, namn) };
  }
  revalidatePath(sakPath(sakId));
  return { fel: null };
}

// Den primära föräldern går inte att ta bort så länge det finns andra.
// Då väljs ingen ny i tysthet, utan Anton får byta primär först.
export async function removeForalder(
  sakId: string,
  relationId: string,
  foralderId: string,
  namn: { barn: string; foralder: string },
): Promise<FormState> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("sak_relationer")
    .delete()
    .eq("id", relationId)
    .eq("barn_id", sakId);
  if (error) {
    if (!/^(23|P0002|42501)/.test(error.code ?? "")) {
      console.error("Kunde inte ta bort förälder:", error);
    }
    return { fel: relationErrorMessage(error, namn) };
  }
  revalidatePath(sakPath(sakId));
  revalidatePath(sakPath(foralderId));
  return { fel: null };
}
