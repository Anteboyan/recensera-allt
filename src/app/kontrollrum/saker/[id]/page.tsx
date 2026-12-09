import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import { hideSak, updateSak } from "@/lib/saker/actions";
import { createClient } from "@/lib/supabase/server";

import { SakFormular } from "../sak-formular";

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
    </main>
  );
}
