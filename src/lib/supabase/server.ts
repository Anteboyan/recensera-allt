import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { Database } from "@/lib/supabase/types";

// Supabase-klient för serverkomponenter, serverfunktioner och route handlers.
// Skapas på nytt för varje förfrågan eftersom den läser förfrågans cookies.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Anropat från en serverkomponent, som inte får sätta cookies.
            // Går bra så länge proxyn förnyar sessionen (kommer i etapp 3).
          }
        },
      },
    },
  );
}
