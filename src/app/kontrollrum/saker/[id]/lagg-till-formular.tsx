"use client";

import { useActionState } from "react";

import type { FormState } from "@/lib/saker/actions";

import { NamnFraga } from "../namn-fraga";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  name: string;
  label: string;
  knapp: string;
  // Förslag i fältet, till exempel befintliga taggar.
  forslag?: string[];
};

// Ett fält och en knapp för att lägga till ett alias eller en tagg på en sak.
export function LaggTillFormular({ action, name, label, knapp, forslag }: Props) {
  const [state, formAction, pending] = useActionState(action, { fel: null });
  const listId = forslag ? `${name}-forslag` : undefined;

  return (
    <form action={formAction}>
      {state.fel && <p role="alert">{state.fel}</p>}
      <p>
        <label htmlFor={name}>{label}</label>
        <input
          id={name}
          name={name}
          list={listId}
          autoComplete="off"
          defaultValue={state.fraga ? state.varden?.namn : ""}
          required
        />
        {forslag && (
          <datalist id={listId}>
            {forslag.map((namn) => (
              <option key={namn} value={namn} />
            ))}
          </datalist>
        )}
        <button type="submit" disabled={pending}>
          {knapp}
        </button>
      </p>
      {state.fraga && <NamnFraga fraga={state.fraga} disabled={pending} />}
    </form>
  );
}
