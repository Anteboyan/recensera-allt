import Link from "next/link";

import { requireAdmin } from "@/lib/auth";
import { STATUS_NAMN } from "@/lib/saker/validering";
import { createClient } from "@/lib/supabase/server";

// Väntar in behörighetskontrollen innan något skickas, som kontrollrummets startsida.
export const instant = false;

export default async function SakerPage() {
  await requireAdmin();
  const supabase = await createClient();
  // Kolumnen namn har svensk sortering i databasen (sv-x-icu).
  const { data: saker, error } = await supabase
    .from("saker")
    .select("id, namn, status, toppkategori")
    .order("namn");
  if (error) throw new Error(`Kunde inte hämta saker: ${error.message}`);

  return (
    <main>
      <p>
        <Link href="/kontrollrum">Kontrollrummet</Link>
      </p>
      <h1>Saker</h1>
      <p>
        <Link href="/kontrollrum/saker/ny">Ny sak</Link>
      </p>
      <ul>
        {saker.map((sak) => (
          <li key={sak.id}>
            <Link href={`/kontrollrum/saker/${sak.id}`}>{sak.namn}</Link>{" "}
            <span>
              ({STATUS_NAMN[sak.status]}
              {sak.toppkategori && ", toppkategori"})
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
