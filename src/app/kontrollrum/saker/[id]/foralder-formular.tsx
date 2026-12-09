"use client";

import { useActionState } from "react";

import type { FormState } from "@/lib/saker/actions";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  // Sakernas namn som förslag i fältet.
  forslag: string[];
  harForaldrar: boolean;
};

export function ForalderFormular({ action, forslag, harForaldrar }: Props) {
  const [state, formAction, pending] = useActionState(action, { fel: null });

  return (
    <form action={formAction}>
      {state.fel && <p role="alert">{state.fel}</p>}
      <p>
        <label htmlFor="foralder">Förälder</label>
        <input
          id="foralder"
          name="foralder"
          list="foralder-forslag"
          autoComplete="off"
          defaultValue={state.fel ? state.varden?.namn : ""}
          required
        />
        <datalist id="foralder-forslag">
          {forslag.map((namn) => (
            <option key={namn} value={namn} />
          ))}
        </datalist>
      </p>
      <p>
        <label htmlFor="typ">Typ</label>
        <select id="typ" name="typ" defaultValue="underart">
          <option value="underart">Underart</option>
          <option value="variant">Variant</option>
        </select>
      </p>
      {harForaldrar ? (
        <p>
          <input id="primar" name="primar" type="checkbox" />
          <label htmlFor="primar">Gör till primär förälder</label>
        </p>
      ) : (
        <p>Den första föräldern blir primär förälder.</p>
      )}
      <button type="submit" disabled={pending}>
        Lägg till förälder
      </button>
    </form>
  );
}
