// Gör en användare till admin. Skapar användaren först om den inte finns,
// eftersom vanlig registrering är avstängd och inloggningen inte skapar konton.
//
// Körs från terminalen, aldrig från sajten:
//   node --env-file=.env.produktion.local scripts/lagg-till-admin.ts <e-post>
//
// Filen med nyckeln ska innehålla SUPABASE_URL och SUPABASE_SECRET_KEY.
// Den stoppas av .gitignore och raderas efter körningen. Servicenyckeln går
// förbi alla säkerhetsregler: den får aldrig in i src/, i Vercel eller i repot.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "../src/lib/supabase/types";

type AdminClient = SupabaseClient<Database>;

export type AddAdminResult = {
  userId: string;
  createdUser: boolean;
  alreadyAdmin: boolean;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAGE_SIZE = 1000;

export function createAdminClient(url: string, secretKey: string): AdminClient {
  if (!url) throw new Error("SUPABASE_URL saknas.");
  if (!secretKey.startsWith("sb_secret_")) {
    throw new Error("SUPABASE_SECRET_KEY måste vara en servicenyckel (börjar med sb_secret_).");
  }
  return createClient<Database>(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function findUserId(client: AdminClient, email: string): Promise<string | null> {
  for (let page = 1; ; page++) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: PAGE_SIZE });
    if (error) throw new Error(`Kunde inte lista användare: ${error.message}`);
    const user = data.users.find((u) => u.email?.toLowerCase() === email);
    if (user) return user.id;
    if (data.users.length < PAGE_SIZE) return null;
  }
}

export async function addAdmin(client: AdminClient, rawEmail: string): Promise<AddAdminResult> {
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) throw new Error("Ogiltig e-postadress.");

  let userId = await findUserId(client, email);
  const createdUser = userId === null;

  if (userId === null) {
    const { data, error } = await client.auth.admin.createUser({ email, email_confirm: true });
    if (error || !data.user) throw new Error(`Kunde inte skapa användaren: ${error?.message}`);
    userId = data.user.id;
  }

  const { data: existing, error: readError } = await client
    .from("admins")
    .select("user_id")
    .eq("user_id", userId);
  if (readError) throw new Error(`Kunde inte läsa admins: ${readError.message}`);
  const alreadyAdmin = (existing ?? []).length > 0;

  if (!alreadyAdmin) {
    const { error } = await client.from("admins").insert({ user_id: userId });
    if (error) throw new Error(`Kunde inte lägga till i admins: ${error.message}`);
  }

  return { userId, createdUser, alreadyAdmin };
}

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error("Ange e-post: node --env-file=<fil> scripts/lagg-till-admin.ts <e-post>");
    process.exit(1);
  }

  const client = createAdminClient(
    process.env.SUPABASE_URL ?? "",
    process.env.SUPABASE_SECRET_KEY ?? "",
  );
  const result = await addAdmin(client, email);

  console.log(`Projekt: ${new URL(process.env.SUPABASE_URL ?? "").host}`);
  console.log(result.createdUser ? "Användaren skapades." : "Användaren fanns redan.");
  console.log(result.alreadyAdmin ? "Den var redan admin." : "Den är nu admin.");
}

// Kör bara när filen startas direkt med node, inte när testet importerar den.
if (import.meta.main) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
