import Link from "next/link";

import { requireAdmin } from "@/lib/auth";

import { logOut } from "./actions";

// Sidan väntar in behörighetskontrollen innan något skickas, så att inget
// av kontrollrummet når den som inte är admin. Se instant i Next-dokumentationen.
export const instant = false;

export default async function ControlRoomPage() {
  await requireAdmin();

  return (
    <main>
      <h1>Hej Anton</h1>
      <nav>
        <Link href="/kontrollrum/saker">Saker</Link>{" "}
        <Link href="/kontrollrum/omdomen">Mina omdömen</Link>{" "}
        <Link href="/kontrollrum/profil">Min profil</Link>
      </nav>
      <form action={logOut}>
        <button type="submit">Logga ut</button>
      </form>
    </main>
  );
}
