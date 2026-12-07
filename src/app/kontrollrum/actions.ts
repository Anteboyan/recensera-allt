"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

// Loggar ut i den här webbläsaren (inte på andra enheter) och skickar till startsidan.
export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
