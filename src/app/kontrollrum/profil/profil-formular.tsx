"use client";

import { useActionState } from "react";

import type { ProfilState } from "@/lib/profiler/actions";
import { SMEKNAMN_MAX } from "@/lib/profiler/validering";

type Props = {
  action: (prev: ProfilState, formData: FormData) => Promise<ProfilState>;
  smeknamn: string | null;
};

export function ProfilFormular({ action, smeknamn }: Props) {
  const [state, formAction, pending] = useActionState(action, { fel: null });

  return (
    <form action={formAction}>
      {state.fel && <p role="alert">{state.fel}</p>}
      {state.sparat && <p role="status">Smeknamnet är sparat.</p>}
      <p>
        <label htmlFor="smeknamn">Smeknamn</label>
        <input
          id="smeknamn"
          name="smeknamn"
          // Nyckeln ger fältet det sparade värdet igen efter en sparning.
          key={state.smeknamn ?? smeknamn ?? ""}
          defaultValue={state.smeknamn ?? smeknamn ?? ""}
          maxLength={SMEKNAMN_MAX * 2}
          required
        />
      </p>
      <button type="submit" disabled={pending}>
        Spara
      </button>
    </form>
  );
}
