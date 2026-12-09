import { describe, expect, it } from "vitest";

import { dbErrorMessage, isSlugConflict } from "@/lib/saker/fel";
import { slugCandidate, validateSak, validateStatus } from "@/lib/saker/validering";

describe("validateSak", () => {
  it("tar bort mellanslag i kanterna och ger tom beskrivning som null", () => {
    expect(validateSak({ namn: "  Måndag ", beskrivning: "   " })).toEqual({
      ok: true,
      data: { namn: "Måndag", beskrivning: null },
    });
  });

  it("behåller beskrivningen utan kantmellanslag", () => {
    expect(validateSak({ namn: "Måndag", beskrivning: " Veckans början. " })).toEqual({
      ok: true,
      data: { namn: "Måndag", beskrivning: "Veckans början." },
    });
  });

  it("gör Å skrivet som A plus ring till ett tecken", () => {
    const result = validateSak({ namn: "Åre", beskrivning: null });
    expect(result.ok && result.data.namn).toBe("Åre");
  });

  it("kräver ett namn", () => {
    expect(validateSak({ namn: "   ", beskrivning: null })).toEqual({
      ok: false,
      fel: "Skriv ett namn.",
    });
    expect(validateSak({ namn: null, beskrivning: null })).toEqual({
      ok: false,
      fel: "Skriv ett namn.",
    });
  });

  it("kräver minst en bokstav eller siffra som går att göra en adress av", () => {
    expect(validateSak({ namn: "!!!", beskrivning: null })).toEqual({
      ok: false,
      fel: "Namnet måste innehålla minst en bokstav (a–ö) eller siffra.",
    });
  });
});

describe("validateStatus", () => {
  it("släpper igenom de tre statusarna", () => {
    expect(validateStatus("synlig")).toBe("synlig");
    expect(validateStatus("granskas")).toBe("granskas");
    expect(validateStatus("dold")).toBe("dold");
  });

  it("stoppar allt annat", () => {
    expect(validateStatus("raderad")).toBeNull();
    expect(validateStatus(null)).toBeNull();
  });
});

describe("slugCandidate", () => {
  it("använder sluggen som den är första gången och lägger sedan till -2, -3", () => {
    expect(slugCandidate("al", 1)).toBe("al");
    expect(slugCandidate("al", 2)).toBe("al-2");
    expect(slugCandidate("al", 3)).toBe("al-3");
  });
});

describe("dbErrorMessage", () => {
  it("översätter namnkrock till svenska med namnet", () => {
    const error = {
      code: "23505",
      message: 'duplicate key value violates unique constraint "saker_namn_unik"',
    };
    expect(dbErrorMessage(error, "Måndag")).toBe("Det finns redan en sak som heter Måndag.");
  });

  it("översätter tomt namn", () => {
    const error = {
      code: "23514",
      message: 'new row for relation "saker" violates check constraint "saker_namn_inte_tomt"',
    };
    expect(dbErrorMessage(error, "")).toBe("Skriv ett namn.");
  });

  it("översätter saknad behörighet", () => {
    expect(dbErrorMessage({ code: "42501", message: "permission denied" }, "x")).toBe(
      "Du har inte behörighet att göra det här.",
    );
  });

  it("ger ett allmänt meddelande för andra fel", () => {
    expect(dbErrorMessage({ code: "XX000", message: "något" }, "x")).toBe(
      "Något gick fel. Försök igen.",
    );
  });
});

describe("isSlugConflict", () => {
  it("känner igen krock på slug men inte på namn", () => {
    expect(
      isSlugConflict({
        code: "23505",
        message: 'duplicate key value violates unique constraint "saker_slug_unik"',
      }),
    ).toBe(true);
    expect(
      isSlugConflict({
        code: "23505",
        message: 'duplicate key value violates unique constraint "saker_namn_unik"',
      }),
    ).toBe(false);
  });
});
