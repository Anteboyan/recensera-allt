import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "@/lib/supabase/types";

// Supabase-klient för klientkomponenter i webbläsaren.
// Använder bara publika nycklar, aldrig servicenyckeln.
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
