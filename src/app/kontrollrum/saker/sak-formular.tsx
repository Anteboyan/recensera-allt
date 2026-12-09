"use client";

import { useActionState } from "react";

import type { FormState } from "@/lib/saker/actions";
import { STATUSAR, STATUS_NAMN, type SakStatus } from "@/lib/saker/validering";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults?: { namn: string; beskrivning: string | null; status: SakStatus };
};

// Formuläret för ny sak och för att ändra en sak. Status visas bara vid ändring.
export function SakFormular({ action, defaults }: Props) {
  const [state, formAction, pending] = useActionState(action, { fel: null });

  return (
    <form action={formAction}>
      {state.fel && <p role="alert">{state.fel}</p>}
      <p>
        <label htmlFor="namn">Namn</label>
        <input id="namn" name="namn" defaultValue={defaults?.namn} required />
      </p>
      <p>
        <label htmlFor="beskrivning">Beskrivning</label>
        <textarea id="beskrivning" name="beskrivning" defaultValue={defaults?.beskrivning ?? ""} />
      </p>
      {defaults && (
        <p>
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={defaults.status}>
            {STATUSAR.map((status) => (
              <option key={status} value={status}>
                {STATUS_NAMN[status]}
              </option>
            ))}
          </select>
        </p>
      )}
      <button type="submit" disabled={pending}>
        Spara
      </button>
    </form>
  );
}
