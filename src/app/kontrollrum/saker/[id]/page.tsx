import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import { hideSak, updateSak } from "@/lib/saker/actions";
import { addAlias, addTagg, removeAlias, removeTagg } from "@/lib/saker/alias-taggar";
import { createClient } from "@/lib/supabase/server";

import { SakFormular } from "../sak-formular";
import { LaggTillFormular } from "./lagg-till-formular";

const svenska = new Intl.Collator("sv");

export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function SakPage({ params }: PageProps<"/kontrollrum/saker/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const { data: sak, error } = await supabase
    .from("saker")
    .select("id, namn, slug, beskrivning, status")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Kunde inte hämta saken: ${error.message}`);
  if (!sak) notFound();

  // Kolumnerna namn har svensk sortering i databasen (sv-x-icu).
  const [aliasSvar, sakTaggarSvar, taggarSvar] = await Promise.all([
    supabase.from("alias").select("id, namn").eq("sak_id", sak.id).order("namn"),
    supabase.from("sak_taggar").select("taggar(id, namn)").eq("sak_id", sak.id),
    supabase.from("taggar").select("namn").order("namn"),
  ]);
  for (const svar of [aliasSvar, sakTaggarSvar, taggarSvar]) {
    if (svar.error) throw new Error(`Kunde inte hämta alias och taggar: ${svar.error.message}`);
  }
  const alias = aliasSvar.data ?? [];
  const sakensTaggar = (sakTaggarSvar.data ?? [])
    .flatMap((rad) => (rad.taggar ? [rad.taggar] : []))
    .sort((a, b) => svenska.compare(a.namn, b.namn));
  const allaTaggar = (taggarSvar.data ?? []).map((tagg) => tagg.namn);

  return (
    <main>
      <p>
        <Link href="/kontrollrum/saker">Alla saker</Link>
      </p>
      <h1>{sak.namn}</h1>
      <p>Adress: {sak.slug}</p>
      <SakFormular action={updateSak.bind(null, sak.id)} defaults={sak} />
      {sak.status !== "dold" && (
        <form action={hideSak.bind(null, sak.id)}>
          <button type="submit">Dölj</button>
        </form>
      )}

      <h2 id="alias-rubrik">Alias</h2>
      <ul aria-labelledby="alias-rubrik">
        {alias.map((rad) => (
          <li key={rad.id}>
            {rad.namn}{" "}
            <form action={removeAlias.bind(null, sak.id, rad.id)} style={{ display: "inline" }}>
              <button type="submit" aria-label={`Ta bort aliaset ${rad.namn}`}>
                Ta bort
              </button>
            </form>
          </li>
        ))}
      </ul>
      <LaggTillFormular
        action={addAlias.bind(null, sak.id)}
        name="alias"
        label="Nytt alias"
        knapp="Lägg till alias"
      />

      <h2 id="taggar-rubrik">Taggar</h2>
      <ul aria-labelledby="taggar-rubrik">
        {sakensTaggar.map((tagg) => (
          <li key={tagg.id}>
            {tagg.namn}{" "}
            <form action={removeTagg.bind(null, sak.id, tagg.id)} style={{ display: "inline" }}>
              <button type="submit" aria-label={`Ta bort taggen ${tagg.namn}`}>
                Ta bort
              </button>
            </form>
          </li>
        ))}
      </ul>
      <LaggTillFormular
        action={addTagg.bind(null, sak.id)}
        name="tagg"
        label="Tagg"
        knapp="Lägg till tagg"
        forslag={allaTaggar}
      />
    </main>
  );
}
