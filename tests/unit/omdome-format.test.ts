import { describe, expect, it } from "vitest";
import { formatSnitt, formatSpridning, statusNamn } from "@/lib/omdomen/format";

describe("formatSnitt", () => {
  it("visar alltid en decimal med komma", () => {
    expect(formatSnitt(3)).toBe("3,0");
    expect(formatSnitt(3.75)).toBe("3,8");
    expect(formatSnitt(4.25)).toBe("4,3");
    expect(formatSnitt(1.04)).toBe("1,0");
  });
});

describe("formatSpridning", () => {
  it("visar en decimal", () => {
    expect(formatSpridning(1.4142135)).toBe("1,4");
    expect(formatSpridning(0)).toBe("0,0");
  });

  it("säger när det finns för få omdömen", () => {
    expect(formatSpridning(null)).toBe("kräver minst 2 omdömen");
  });
});

describe("statusNamn", () => {
  it("ger statusen på svenska", () => {
    expect(statusNamn("synlig")).toBe("Synlig");
    expect(statusNamn("granskas")).toBe("Granskas");
    expect(statusNamn("dold")).toBe("Dold");
  });
});
