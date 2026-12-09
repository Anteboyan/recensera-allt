import { describe, expect, it } from "vitest";

import { antalTecken } from "@/lib/tecken";
import { profilErrorMessage } from "@/lib/profiler/fel";
import { validateSmeknamn } from "@/lib/profiler/validering";

describe("antalTecken", () => {
  it("räknar tecken som databasen gör, inte UTF-16-enheter", () => {
    expect(antalTecken("åäö")).toBe(3);
    expect(antalTecken("😀😀")).toBe(2);
  });
});

describe("validateSmeknamn", () => {
  it("tar bort mellanslag i kanterna och flera i rad", () => {
    expect(validateSmeknamn("  Anton   S ")).toEqual({ ok: true, smeknamn: "Anton S" });
  });

  it("gör Å skrivet som A plus ring till ett tecken", () => {
    expect(validateSmeknamn("Åse")).toEqual({ ok: true, smeknamn: "Åse" });
  });

  it("kräver minst 2 tecken efter trim", () => {
    expect(validateSmeknamn(" Ö ")).toEqual({
      ok: false,
      fel: "Smeknamnet behöver vara minst 2 tecken.",
    });
    expect(validateSmeknamn(" Öb ")).toEqual({ ok: true, smeknamn: "Öb" });
  });

  it("tillåter högst 30 tecken", () => {
    expect(validateSmeknamn("ö".repeat(30))).toEqual({ ok: true, smeknamn: "ö".repeat(30) });
    expect(validateSmeknamn("ö".repeat(31))).toEqual({
      ok: false,
      fel: "Smeknamnet får vara högst 30 tecken.",
    });
  });

  it("klarar att fältet saknas", () => {
    expect(validateSmeknamn(null).ok).toBe(false);
  });
});

describe("profilErrorMessage", () => {
  it("översätter krock i smeknamn", () => {
    const error = {
      code: "23505",
      message: 'duplicate key value violates unique constraint "profiler_smeknamn_unik"',
    };
    expect(profilErrorMessage(error)).toBe("Smeknamnet är redan taget.");
  });

  it("översätter längdregeln", () => {
    const error = {
      code: "23514",
      message:
        'new row for relation "profiler" violates check constraint "profiler_smeknamn_langd"',
    };
    expect(profilErrorMessage(error)).toBe("Smeknamnet behöver vara 2–30 tecken.");
  });

  it("översätter saknad behörighet och okända fel", () => {
    expect(profilErrorMessage({ code: "42501", message: "permission denied" })).toBe(
      "Du har inte behörighet att göra det här.",
    );
    expect(profilErrorMessage({ code: "XX000", message: "något" })).toBe(
      "Något gick fel. Försök igen.",
    );
  });
});
