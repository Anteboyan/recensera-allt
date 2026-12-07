import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

// Sant om den inloggade användaren är admin. Frågar databasens is_admin(),
// så att regeln bara finns på ett ställe.
export async function isAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_admin");
  if (error) throw new Error(`Kunde inte kontrollera admin: ${error.message}`);
  return data === true;
}

// Den riktiga spärren för kontrollrummet. Anropas först i varje skyddad sida
// och serverfunktion, oavsett vad proxyn redan kontrollerat.
// Ej inloggad: till inloggningen. Inloggad men inte admin: utloggning.
export const requireAdmin = cache(async () => {
  // Behörighet avgörs bara vid en riktig förfrågan, aldrig i en förrendering.
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) redirect("/kontrollrum/logga-in");
  if (!(await isAdmin())) redirect("/kontrollrum/auth/ingen-tillgang");
  return data.claims;
});
