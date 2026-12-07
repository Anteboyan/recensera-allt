import { createClient } from "@/lib/supabase/server";

// Sant om den inloggade användaren är admin. Frågar databasens is_admin(),
// så att regeln bara finns på ett ställe.
export async function isAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_admin");
  if (error) throw new Error(`Kunde inte kontrollera admin: ${error.message}`);
  return data === true;
}
