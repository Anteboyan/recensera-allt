import { describe, expect, it } from "vitest";

import { granskaNamn } from "@/lib/saker/namnhjalp";

describe("granskaNamn", () => {
  it("släpper igenom vanliga namn", () => {
    expect(granskaNamn("Tider")).toBeNull();
    expect(granskaNamn("Känslan av att somna på soffan")).toBeNull();
    expect(granskaNamn("Måndag (på semestern)")).toBeNull();
    expect(granskaNamn('"Sommarpratarna"')).toBeNull();
    expect(granskaNamn("Rock'n'roll")).toBeNull();
  });

  it("påpekar inte frågetecken, utropstecken eller tre punkter", () => {
    expect(granskaNamn("Varför?")).toBeNull();
    expect(granskaNamn("Äntligen fredag!")).toBeNull();
    expect(granskaNamn("Väntan...")).toBeNull();
  });

  it("föreslår namnet utan ett citattecken som saknar partner", () => {
    expect(granskaNamn('tider"')).toEqual({
      orsak: "Namnet slutar med ett citattecken som saknar sin partner.",
      forslag: "tider",
    });
    expect(granskaNamn("”tider")).toEqual({
      orsak: "Namnet börjar med ett citattecken som saknar sin partner.",
      forslag: "tider",
    });
  });

  it("föreslår namnet utan en parentes som saknar partner", () => {
    expect(granskaNamn("(Måndag")).toEqual({
      orsak: "Namnet börjar med en parentes som saknar sin partner.",
      forslag: "Måndag",
    });
    expect(granskaNamn("Måndag (på semestern))")?.forslag).toBe("Måndag (på semestern)");
  });

  it("föreslår namnet utan punkt eller komma sist", () => {
    expect(granskaNamn("Tider.")).toEqual({
      orsak: "Namnet slutar med en punkt.",
      forslag: "Tider",
    });
    expect(granskaNamn("Tider,")?.orsak).toBe("Namnet slutar med ett komma.");
  });

  it("föreslår vanlig stavning för namn med bara versaler", () => {
    expect(granskaNamn("ÄPPELTRÄD")).toEqual({
      orsak: "Namnet är skrivet med bara versaler.",
      forslag: "Äppelträd",
    });
    expect(granskaNamn("ÄPPELTRÄD", { versaler: false })).toBeNull();
  });

  it("rättar allt på en gång men nämner det första", () => {
    expect(granskaNamn('TIDER."')).toEqual({
      orsak: "Namnet slutar med ett citattecken som saknar sin partner.",
      forslag: "Tider",
    });
  });

  it("använder rätt ord för alias och taggar", () => {
    expect(granskaNamn('tider"', { subjekt: "Aliaset" })?.orsak).toBe(
      "Aliaset slutar med ett citattecken som saknar sin partner.",
    );
  });

  it("ger inget förslag om det inte blir något kvar", () => {
    expect(granskaNamn('"')).toBeNull();
  });
});
