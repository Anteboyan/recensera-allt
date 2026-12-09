import { describe, expect, it } from "vitest";

import { slugify } from "@/lib/slug";

describe("slugify", () => {
  it("gör om å, ä och ö och sätter bindestreck mellan orden", () => {
    expect(slugify("Första måndagen på året")).toBe("forsta-mandagen-pa-aret");
  });

  it("gör om ö mitt i ett ord", () => {
    expect(slugify("Ljud i köket")).toBe("ljud-i-koket");
  });

  it("tar bort mellanslag i kanterna och gör stort Å litet", () => {
    expect(slugify("  Åre  ")).toBe("are");
  });

  it("gör snedstreck till bindestreck", () => {
    expect(slugify("Göteborg/Mölndal")).toBe("goteborg-molndal");
  });

  it("gör om é", () => {
    expect(slugify("Crème brûlée")).toBe("cr-me-br-lee");
  });

  it("slår ihop flera tecken i rad till ett bindestreck", () => {
    expect(slugify("Mat -- och   dryck!")).toBe("mat-och-dryck");
  });

  it("behåller siffror", () => {
    expect(slugify("Kl. 03:00")).toBe("kl-03-00");
  });

  it("ger tom slug när namnet saknar bokstäver och siffror", () => {
    expect(slugify("!!!")).toBe("");
  });

  // Samma slug står för hand i migreringen för toppkategorierna (T26).
  it("ger de slug som migreringen för toppkategorierna använder", () => {
    const toppkategorier: Record<string, string> = {
      Platser: "platser",
      Natur: "natur",
      Tider: "tider",
      "Händelser och ögonblick": "handelser-och-ogonblick",
      "Göranden och vanor": "goranden-och-vanor",
      "Känslor och tillstånd": "kanslor-och-tillstand",
      Sinnesintryck: "sinnesintryck",
      "Mat och dryck": "mat-och-dryck",
      Ting: "ting",
      "Människor och roller": "manniskor-och-roller",
      Kultur: "kultur",
    };
    for (const [namn, slug] of Object.entries(toppkategorier)) {
      expect(slugify(namn)).toBe(slug);
    }
  });
});
