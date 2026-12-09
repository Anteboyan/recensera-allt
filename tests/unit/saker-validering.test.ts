import { describe, expect, it } from "vitest";

import {
  aliasErrorMessage,
  dbErrorMessage,
  isSlugConflict,
  isTaggSlugConflict,
  relationErrorMessage,
  taggErrorMessage,
} from "@/lib/saker/fel";
import {
  sammaNamn,
  slugCandidate,
  validateAlias,
  validateSak,
  validateStatus,
  validateTagg,
} from "@/lib/saker/validering";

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

  it("översätter krock med ett alias när en sak sparas", () => {
    const error = {
      code: "23505",
      message: 'namnet krockar med ett alias "sak_namn_krockar_med_alias"',
    };
    expect(dbErrorMessage(error, "Måndagar")).toBe("Det finns redan ett alias som heter Måndagar.");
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

describe("aliasErrorMessage", () => {
  it("översätter krock med ett annat alias", () => {
    const error = {
      code: "23505",
      message: 'duplicate key value violates unique constraint "alias_namn_unik"',
    };
    expect(aliasErrorMessage(error, "Måndagar")).toBe(
      "Det finns redan ett alias som heter Måndagar.",
    );
  });

  it("översätter krock med en saks namn", () => {
    const error = {
      code: "23505",
      message: 'namnet krockar med en sak "alias_namn_krockar_med_sak"',
    };
    expect(aliasErrorMessage(error, "Tider")).toBe("Det finns redan en sak som heter Tider.");
  });

  it("översätter tomt alias och saknad behörighet", () => {
    expect(
      aliasErrorMessage(
        { code: "23514", message: 'violates check constraint "alias_namn_inte_tomt"' },
        "",
      ),
    ).toBe("Skriv ett alias.");
    expect(aliasErrorMessage({ code: "42501", message: "permission denied" }, "x")).toBe(
      "Du har inte behörighet att göra det här.",
    );
  });
});

describe("taggErrorMessage", () => {
  it("översätter dubblett av tagg och dubblett av koppling", () => {
    expect(
      taggErrorMessage(
        {
          code: "23505",
          message: 'duplicate key value violates unique constraint "taggar_namn_unik"',
        },
        "jobbigt",
      ),
    ).toBe("Det finns redan en tagg som heter jobbigt.");
    expect(
      taggErrorMessage(
        {
          code: "23505",
          message: 'duplicate key value violates unique constraint "sak_taggar_par_unik"',
        },
        "jobbigt",
      ),
    ).toBe("Saken har redan taggen jobbigt.");
  });

  it("översätter tomt namn och ger ett allmänt meddelande annars", () => {
    expect(
      taggErrorMessage(
        { code: "23514", message: 'violates check constraint "taggar_namn_inte_tomt"' },
        "",
      ),
    ).toBe("Skriv en tagg.");
    expect(taggErrorMessage({ code: "XX000", message: "något" }, "x")).toBe(
      "Något gick fel. Försök igen.",
    );
  });
});

describe("isTaggSlugConflict", () => {
  it("känner igen krock på taggens slug", () => {
    expect(
      isTaggSlugConflict({
        code: "23505",
        message: 'duplicate key value violates unique constraint "taggar_slug_unik"',
      }),
    ).toBe(true);
    expect(
      isTaggSlugConflict({
        code: "23505",
        message: 'duplicate key value violates unique constraint "saker_slug_unik"',
      }),
    ).toBe(false);
  });
});

describe("validateAlias och validateTagg", () => {
  it("tar bort kantmellanslag", () => {
    expect(validateAlias("  Måndagar ")).toEqual({ ok: true, namn: "Måndagar" });
    expect(validateTagg(" jobbigt ")).toEqual({ ok: true, namn: "jobbigt" });
  });

  it("gör flera mellanslag i rad till ett", () => {
    expect(validateAlias("Första   måndagen")).toEqual({ ok: true, namn: "Första måndagen" });
    expect(validateTagg("lite  jobbigt")).toEqual({ ok: true, namn: "lite jobbigt" });
    const sak = validateSak({ namn: "Första \t måndagen", beskrivning: null });
    expect(sak.ok && sak.data.namn).toBe("Första måndagen");
  });

  it("kräver ett namn", () => {
    expect(validateAlias("  ")).toEqual({ ok: false, fel: "Skriv ett alias." });
    expect(validateTagg(null)).toEqual({ ok: false, fel: "Skriv en tagg." });
  });

  it("sparar taggar med små bokstäver, även Å, Ä och Ö", () => {
    expect(validateTagg(" Jobbigt ")).toEqual({ ok: true, namn: "jobbigt" });
    expect(validateTagg("ÅÄÖ-KÄNSLA")).toEqual({ ok: true, namn: "åäö-känsla" });
  });

  it("kräver att en tagg går att göra en adress av", () => {
    expect(validateTagg("!!!")).toEqual({
      ok: false,
      fel: "Taggen måste innehålla minst en bokstav (a–ö) eller siffra.",
    });
  });
});

describe("sammaNamn", () => {
  it("jämför utan skiftläge och kantmellanslag, även å, ä och ö", () => {
    expect(sammaNamn(" JOBBIGT ", "jobbigt")).toBe(true);
    expect(sammaNamn("ÅÄÖ", "åäö")).toBe(true);
    expect(sammaNamn("al", "ål")).toBe(false);
  });
});

describe("relationErrorMessage", () => {
  const namn = { barn: "Måndag", foralder: "Tider" };
  const fall: [string, string, string][] = [
    [
      "23514",
      'kopplingen skulle ge en cykel "sak_relationer_cykel"',
      "Tider ligger redan under Måndag, så kopplingen skulle bli en cirkel.",
    ],
    [
      "23514",
      'violates check constraint "sak_relationer_inte_egen_foralder"',
      "En sak kan inte vara sin egen förälder.",
    ],
    [
      "23514",
      'en toppkategori har ingen förälder "sak_relationer_toppkategori"',
      "Måndag är en toppkategori och kan inte ha någon förälder.",
    ],
    [
      "23514",
      'en sak med föräldrar måste ha en primär förälder "sak_relationer_minst_en_primar"',
      "Välj en annan primär förälder innan du tar bort den här.",
    ],
    [
      "23505",
      'duplicate key value violates unique constraint "sak_relationer_en_primar"',
      "Måndag har redan en primär förälder.",
    ],
    [
      "23505",
      'duplicate key value violates unique constraint "sak_relationer_par_unik"',
      "Tider är redan förälder till Måndag.",
    ],
    [
      "P0002",
      'saken är inte förälder "sak_relationer_finns_inte"',
      "Tider är inte längre förälder till Måndag.",
    ],
    ["23503", "violates foreign key constraint", "Saken finns inte längre."],
    ["42501", "bara admin får ändra trädet", "Du har inte behörighet att göra det här."],
    ["XX000", "något", "Något gick fel. Försök igen."],
  ];

  it.each(fall)("översätter %s %s", (code, message, svar) => {
    expect(relationErrorMessage({ code, message }, namn)).toBe(svar);
  });
});
