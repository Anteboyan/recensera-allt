import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { isProtectedPath } from "@/lib/kontrollrum-vagar";
import type { Database } from "@/lib/supabase/types";

// Cachehuvuden som Supabase skickar med vid förnyelse. De hindrar att ett svar
// med någons session sparas i en cache och visas för någon annan.
const CACHE_HEADERS = ["cache-control", "expires", "pragma"];

// Körs av proxyn för varje förfrågan: förnyar sessionen och gör en snabb
// kontroll av kontrollrummet. Ingen databasfråga här, den görs i requireAdmin().
// Bygger på Supabase guide för Next.js (server-side auth).
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value),
          );
        },
      },
    },
  );

  // Ingen kod mellan createServerClient och getClaims(): det är här sessionen
  // förnyas. getClaims() verifierar token, till skillnad från getSession().
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims && isProtectedPath(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/kontrollrum/logga-in";
    url.search = "";
    const redirect = NextResponse.redirect(url);
    // Ta med eventuella kakor (till exempel en rensad session) och cachehuvuden.
    supabaseResponse.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    for (const header of CACHE_HEADERS) {
      const value = supabaseResponse.headers.get(header);
      if (value) redirect.headers.set(header, value);
    }
    return redirect;
  }

  // Måste vara exakt det svar som setAll senast byggde, annars tappas
  // den förnyade sessionen och användaren loggas ut.
  return supabaseResponse;
}
