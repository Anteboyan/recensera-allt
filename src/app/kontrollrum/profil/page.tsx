import Link from "next/link";

import { requireAdmin } from "@/lib/auth";
import { saveProfil } from "@/lib/profiler/actions";
import { createClient } from "@/lib/supabase/server";

import { ProfilFormular } from "./profil-formular";

export const instant = false;

export default async function ProfilPage() {
  const claims = await requireAdmin();
  const supabase = await createClient();
  const { data: profil, error } = await supabase
    .from("profiler")
    .select("smeknamn")
    .eq("id", claims.sub)
    .maybeSingle();
  if (error) throw new Error(`Kunde inte hämta profilen: ${error.message}`);

  return (
    <main>
      <p>
        <Link href="/kontrollrum">Kontrollrummet</Link>
      </p>
      <h1>Min profil</h1>
      <p>Smeknamnet syns vid dina omdömen.</p>
      <ProfilFormular action={saveProfil} smeknamn={profil?.smeknamn ?? null} />
    </main>
  );
}
