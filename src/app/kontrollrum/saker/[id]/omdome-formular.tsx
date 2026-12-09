"use client";

import { useActionState, useState } from "react";

import type { OmdomeState } from "@/lib/omdomen/actions";
import { BETYG, RUBRIK_MAX, teckenKvar } from "@/lib/omdomen/validering";

type Props = {
  action: (prev: OmdomeState, formData: FormData) => Promise<OmdomeState>;
  omdome: { betyg: number; rubrik: string | null; text: string } | null;
};

// Tillfälligt formulär i kontrollrummet. Den riktiga skrivsidan byggs som publik sida.
export function OmdomeFormular({ action, omdome }: Props) {
  const [state, formAction, pending] = useActionState(action, { fel: null });
  // Efter ett fel visas det som skickades, efter en sparning det som sparades.
  const varden = state.varden ?? {
    betyg: omdome ? String(omdome.betyg) : "",
    rubrik: omdome?.rubrik ?? "",
    text: omdome?.text ?? "",
  };
  const [text, setText] = useState(varden.text);
  const kvar = teckenKvar(text);

  return (
    <form action={formAction}>
      {state.fel && <p role="alert">{state.fel}</p>}
      {state.sparat && <p>Omdömet är sparat.</p>}
      <fieldset>
        <legend>Betyg</legend>
        {BETYG.map((betyg) => (
          <label key={betyg}>
            <input
              type="radio"
              name="betyg"
              value={betyg}
              defaultChecked={varden.betyg === String(betyg)}
              required
            />{" "}
            {betyg}{" "}
          </label>
        ))}
      </fieldset>
      <p>
        <label htmlFor="rubrik">Rubrik (frivillig)</label>
        <input id="rubrik" name="rubrik" defaultValue={varden.rubrik} maxLength={RUBRIK_MAX * 2} />
      </p>
      <p>
        <label htmlFor="text">Text</label>
        <textarea
          id="text"
          name="text"
          defaultValue={varden.text}
          onChange={(event) => setText(event.target.value)}
          aria-describedby="text-kvar"
          rows={8}
          required
        />
      </p>
      <p id="text-kvar" aria-live="polite">
        {kvar}
      </p>
      <button type="submit" disabled={pending}>
        {omdome ? "Spara ändringen" : "Spara omdömet"}
      </button>
    </form>
  );
}
