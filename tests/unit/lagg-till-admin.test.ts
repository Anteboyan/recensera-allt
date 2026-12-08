import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";

import { createClient } from "@supabase/supabase-js";
import { afterAll, describe, expect, it } from "vitest";

import { addAdmin, createAdminClient } from "../../scripts/lagg-till-admin";

// Körs mot den lokala databasen (pnpm db:start), aldrig mot den skarpa.
// Den lokala servicenyckeln hämtas från Supabase CLI och finns bara på datorn.
function localSupabase() {
  const output = execFileSync("pnpm", ["exec", "supabase", "status", "-o", "env"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const value = (name: string) =>
    new RegExp(`^${name}="?([^"\\n]+)"?$`, "m").exec(output)?.[1] ?? "";
  return {
    url: value("API_URL"),
    secretKey: value("SECRET_KEY"),
    publishableKey: value("PUBLISHABLE_KEY"),
  };
}

const { url, secretKey, publishableKey } = localSupabase();
const client = createAdminClient(url, secretKey);
const email = `admin-${randomUUID()}@lokal.test`;
let userId = "";

afterAll(async () => {
  // Raden i admins försvinner med användaren (on delete cascade).
  if (userId) await client.auth.admin.deleteUser(userId);
});

describe("addAdmin", () => {
  it("skapar användaren med bekräftad e-post och gör den till admin", async () => {
    const result = await addAdmin(client, email);
    userId = result.userId;

    expect(result).toMatchObject({ createdUser: true, alreadyAdmin: false });

    const { data: user } = await client.auth.admin.getUserById(userId);
    expect(user.user?.email).toBe(email);
    expect(user.user?.email_confirmed_at).toBeTruthy();

    const { data: rows } = await client.from("admins").select("user_id").eq("user_id", userId);
    expect(rows).toHaveLength(1);
  });

  it("går att köra igen utan fel och utan dubbletter", async () => {
    const result = await addAdmin(client, email.toUpperCase());

    expect(result).toEqual({ userId, createdUser: false, alreadyAdmin: true });

    const { data: rows } = await client.from("admins").select("user_id").eq("user_id", userId);
    expect(rows).toHaveLength(1);
  });

  it("vägrar en ogiltig e-postadress", async () => {
    await expect(addAdmin(client, "inte-en-adress")).rejects.toThrow("Ogiltig e-postadress");
  });

  it("vägrar en publik nyckel", () => {
    expect(() => createAdminClient(url, "sb_publishable_abc")).toThrow("servicenyckel");
  });
});

// Kontroll att den nya användaren inte kan läsa admins själv: servicenyckeln
// behövs, inte bara en vanlig klient.
describe("admins utan servicenyckel", () => {
  it("syns inte för anonym klient", async () => {
    const anon = createClient(url, publishableKey);
    const { data } = await anon.from("admins").select("user_id");
    expect(data ?? []).toHaveLength(0);
  });
});
