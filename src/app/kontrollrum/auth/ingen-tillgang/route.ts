import { NextResponse, type NextRequest } from "next/server";

import { isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Hit skickar requireAdmin() den som är inloggad men inte admin. Utloggningen
// sker här eftersom serverkomponenter inte får skriva kakor. Admin loggas
// aldrig ut härifrån, så en länk hit kan inte användas för att kasta ut Anton.
export async function GET(request: NextRequest) {
  if (await isAdmin()) return NextResponse.redirect(new URL("/kontrollrum", request.url));

  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  return NextResponse.redirect(new URL("/kontrollrum/logga-in?fel=ingen-tillgang", request.url));
}
