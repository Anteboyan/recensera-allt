import Link from "next/link";

import { requireAdmin } from "@/lib/auth";
import { createSak } from "@/lib/saker/actions";

import { SakFormular } from "../sak-formular";

export const instant = false;

export default async function NySakPage() {
  await requireAdmin();

  return (
    <main>
      <p>
        <Link href="/kontrollrum/saker">Alla saker</Link>
      </p>
      <h1>Ny sak</h1>
      <SakFormular action={createSak} />
    </main>
  );
}
