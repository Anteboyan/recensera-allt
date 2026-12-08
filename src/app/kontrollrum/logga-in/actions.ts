"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { loginLinkTarget } from "@/lib/inloggning-adress";
import { createClient } from "@/lib/supabase/server";

// Adressen som anropet kom till. Används bara lokalt, på Vercel väljs
// adressen från Vercels egna variabler (se loginLinkTarget).
async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

// Fel som betyder att adressen inte har något konto. De visas aldrig,
// så att ingen kan testa fram vilken adress som släpps in.
const UNKNOWN_EMAIL_CODES = new Set(["otp_disabled", "signup_disabled", "user_not_found"]);

export async function sendLoginLink(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) redirect("/kontrollrum/logga-in");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: loginLinkTarget(
        {
          VERCEL_ENV: process.env.VERCEL_ENV,
          VERCEL_BRANCH_URL: process.env.VERCEL_BRANCH_URL,
          VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
        },
        await requestOrigin(),
      ),
    },
  });

  if (error && !UNKNOWN_EMAIL_CODES.has(error.code ?? "")) {
    console.error("Kunde inte skicka inloggningslänk:", error.code, error.message);
    redirect("/kontrollrum/logga-in?fel=okant");
  }

  redirect("/kontrollrum/logga-in?skickat=1");
}
