import Link from "next/link";

import { requireAdmin } from "@/lib/auth";
import { formatDatum } from "@/lib/datum";
import { statusNamn } from "@/lib/omdomen/format";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function MinaOmdomenPage() {
  const claims = await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recensioner")
    .select("id, betyg, rubrik, status, skapad, sak:saker(id, namn)")
    .eq("profil_id", claims.sub)
    .order("skapad", { ascending: false });
  if (error) throw new Error(`Kunde inte hämta omdömena: ${error.message}`);
  const omdomen = data ?? [];

  return (
    <main>
      <p>
        <Link href="/kontrollrum">Kontrollrummet</Link>
      </p>
      <h1>Mina omdömen</h1>
      {omdomen.length === 0 ? (
        <p>Du har inte skrivit några omdömen än.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th scope="col">Sak</th>
              <th scope="col">Betyg</th>
              <th scope="col">Rubrik</th>
              <th scope="col">Status</th>
              <th scope="col">Skrivet</th>
            </tr>
          </thead>
          <tbody>
            {omdomen.map((omdome) => (
              <tr key={omdome.id}>
                <td>
                  {omdome.sak && (
                    <Link href={`/kontrollrum/saker/${omdome.sak.id}`}>{omdome.sak.namn}</Link>
                  )}
                </td>
                <td>{omdome.betyg}</td>
                <td>{omdome.rubrik ?? ""}</td>
                <td>{statusNamn(omdome.status)}</td>
                <td>{formatDatum(new Date(omdome.skapad))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
