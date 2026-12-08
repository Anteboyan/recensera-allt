"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

// Fel som betyder att adressen inte har något konto. De visas aldrig,
// så att ingen kan testa fram vilken adress som släpps in.
const UNKNOWN_EMAIL_CODES = new Set(["otp_disabled", "signup_disabled", "user_not_found"]);

export async function sendLoginLink(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) redirect("/kontrollrum/logga-in");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  });

  if (error && !UNKNOWN_EMAIL_CODES.has(error.code ?? "")) {
    console.error("Kunde inte skicka inloggningslänk:", error.code, error.message);
    redirect("/kontrollrum/logga-in?fel=okant");
  }

  redirect("/kontrollrum/logga-in?skickat=1");
}
