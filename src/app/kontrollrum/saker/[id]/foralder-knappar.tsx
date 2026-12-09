"use client";

import { useActionState } from "react";

import type { FormState } from "@/lib/saker/actions";

type Props = {
  foralder: string;
  primar: boolean;
  bytPrimar: () => Promise<FormState>;
  taBort: () => Promise<FormState>;
};

// Knapparna på en förälderrad. Fel visas på raden, på svenska.
export function ForalderKnappar({ foralder, primar, bytPrimar, taBort }: Props) {
  const [state, formAction, pending] = useActionState(
    (_prev: FormState, formData: FormData) =>
      formData.get("val") === "primar" ? bytPrimar() : taBort(),
    { fel: null },
  );

  return (
    <form action={formAction} style={{ display: "inline" }}>
      {!primar && (
        <>
          <button
            type="submit"
            name="val"
            value="primar"
            disabled={pending}
            aria-label={`Gör ${foralder} till primär`}
          >
            Gör till primär
          </button>{" "}
        </>
      )}
      <button
        type="submit"
        name="val"
        value="ta-bort"
        disabled={pending}
        aria-label={`Ta bort kopplingen till ${foralder}`}
      >
        Ta bort koppling
      </button>
      {state.fel && <p role="alert">{state.fel}</p>}
    </form>
  );
}
