import { describe, expect, it } from "vitest";

import { omdomeErrorMessage } from "@/lib/omdomen/fel";
import { teckenKvar, validateOmdome } from "@/lib/omdomen/validering";

const text140 = "å".repeat(140);

describe("validateOmdome", () => {
  it("godkänner betyg, rubrik och text och tar bort kantmellanslag", () => {
    expect(validateOmdome({ betyg: "3", rubrik: "  Bra dag ", text: `  ${text140}\n` })).toEqual({
      ok: true,
      data: { betyg: 3, rubrik: "Bra dag", text: text140 },
    });
  });

  it("gör en tom rubrik till ingen rubrik", () => {
    const result = validateOmdome({ betyg: "1", rubrik: "   ", text: text140 });
    expect(result.ok && result.data.rubrik).toBeNull();
  });

  it("behåller radbrytningar inne i texten", () => {
    const text = `${"a".repeat(70)}\n\n${"b".repeat(70)}`;
    const result = validateOmdome({ betyg: "5", rubrik: null, text });
    expect(result.ok && result.data.text).toBe(text);
  });

  it("kräver ett betyg från 1 till 5", () => {
    for (const betyg of [null, "", "0", "6", "2.5", "tre"]) {
      expect(validateOmdome({ betyg, rubrik: null, text: text140 })).toEqual({
        ok: false,
        fel: "Välj ett betyg från 1 till 5.",
      });
    }
  });

  it("kräver minst 140 tecken text efter trim", () => {
    expect(validateOmdome({ betyg: "2", rubrik: null, text: `  ${"å".repeat(139)}  ` })).toEqual({
      ok: false,
      fel: "Texten behöver vara minst 140 tecken.",
    });
  });

  it("räknar tecken som databasen, så att emoji räknas som ett", () => {
    const result = validateOmdome({ betyg: "2", rubrik: null, text: "😀".repeat(140) });
    expect(result.ok).toBe(true);
  });

  it("tillåter högst 10 000 tecken text", () => {
    expect(validateOmdome({ betyg: "2", rubrik: null, text: "a".repeat(10000) }).ok).toBe(true);
    expect(validateOmdome({ betyg: "2", rubrik: null, text: "a".repeat(10001) })).toEqual({
      ok: false,
      fel: "Texten får vara högst 10\u00a0000 tecken.",
    });
  });

  it("tillåter högst 120 tecken rubrik", () => {
    expect(validateOmdome({ betyg: "2", rubrik: "r".repeat(120), text: text140 }).ok).toBe(true);
    expect(validateOmdome({ betyg: "2", rubrik: "r".repeat(121), text: text140 })).toEqual({
      ok: false,
      fel: "Rubriken får vara högst 120 tecken.",
    });
  });
});

describe("teckenKvar", () => {
  it("säger hur många tecken som saknas till 140", () => {
    expect(teckenKvar("a".repeat(117))).toBe("23 tecken kvar till 140");
    expect(teckenKvar("")).toBe("140 tecken kvar till 140");
    expect(teckenKvar(`  ${"a".repeat(139)}  `)).toBe("1 tecken kvar till 140");
  });

  it("säger inget när texten är lång nog", () => {
    expect(teckenKvar(text140)).toBeNull();
  });

  it("säger till när texten är för lång", () => {
    expect(teckenKvar("a".repeat(10002))).toBe("2 tecken för mycket");
  });
});

describe("omdomeErrorMessage", () => {
  const check = (constraint: string) => ({
    code: "23514",
    message: `new row for relation "recensioner" violates check constraint "${constraint}"`,
  });

  it("översätter reglerna för betyg, text och rubrik", () => {
    expect(omdomeErrorMessage(check("recensioner_betyg"), "Måndag")).toBe(
      "Välj ett betyg från 1 till 5.",
    );
    expect(omdomeErrorMessage(check("recensioner_text_langd"), "Måndag")).toBe(
      "Texten behöver vara mellan 140 och 10\u00a0000 tecken.",
    );
    expect(omdomeErrorMessage(check("recensioner_rubrik"), "Måndag")).toBe(
      "Rubriken behöver vara mellan 1 och 120 tecken.",
    );
  });

  it("översätter ett andra omdöme om samma sak", () => {
    const error = {
      code: "23505",
      message: 'duplicate key value violates unique constraint "recensioner_sak_profil_unik"',
    };
    expect(omdomeErrorMessage(error, "Måndag")).toBe("Du har redan skrivit ett omdöme om Måndag.");
  });

  it("översätter svarsreglerna", () => {
    const svar = (constraint: string, text: string) => ({
      code: "23514",
      message: `${text} "${constraint}"`,
    });
    expect(
      omdomeErrorMessage(svar("recensioner_svar_annan_sak", "svaret gäller en annan sak"), "Måndag"),
    ).toBe("Ett svar måste gälla samma sak som omdömet det svarar på.");
    expect(
      omdomeErrorMessage(
        svar("recensioner_svar_sig_sjalv", "man kan inte svara på sitt eget omdöme"),
        "Måndag",
      ),
    ).toBe("Du kan inte svara på ditt eget omdöme.");
    expect(
      omdomeErrorMessage(svar("recensioner_svar_ej_synligt", "omdömet är inte synligt"), "Måndag"),
    ).toBe("Omdömet går inte att svara på just nu.");
  });

  it("översätter saknad profil och saknad sak", () => {
    const fk = (constraint: string) => ({
      code: "23503",
      message: `insert or update on table "recensioner" violates foreign key constraint "${constraint}"`,
    });
    expect(omdomeErrorMessage(fk("recensioner_profil_id_fkey"), "Måndag")).toBe(
      "Välj ett smeknamn i Min profil innan du skriver ett omdöme.",
    );
    expect(omdomeErrorMessage(fk("recensioner_sak_id_fkey"), "Måndag")).toBe(
      "Saken finns inte längre.",
    );
  });

  it("översätter saknad behörighet och okända fel", () => {
    expect(omdomeErrorMessage({ code: "42501", message: "permission denied" }, "Måndag")).toBe(
      "Du har inte behörighet att göra det här.",
    );
    expect(omdomeErrorMessage({ code: "XX000", message: "något" }, "Måndag")).toBe(
      "Något gick fel. Försök igen.",
    );
  });
});
