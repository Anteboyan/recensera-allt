import type { Fraga } from "@/lib/saker/namnhjalp";

// Frågan om ett möjligt slarvfel i ett namn. Ligger efter formulärets vanliga
// knapp, så att Enter fortfarande sparar som vanligt.
export function NamnFraga({ fraga, disabled }: { fraga: Fraga; disabled: boolean }) {
  return (
    <div role="status">
      <p>
        {fraga.orsak} Menade du <strong>{fraga.forslag}</strong>?
      </p>
      <input type="hidden" name="forslag" value={fraga.forslag} />
      <button type="submit" name="val" value="forslag" disabled={disabled}>
        Använd ”{fraga.forslag}”
      </button>{" "}
      <button type="submit" name="val" value="behall" disabled={disabled}>
        Spara som jag skrev
      </button>
    </div>
  );
}
