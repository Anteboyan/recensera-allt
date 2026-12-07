import { describe, expect, it } from "vitest";
import { formatDatum } from "@/lib/datum";

describe("formatDatum", () => {
  it("ger svenskt datum med månadsnamn", () => {
    expect(formatDatum(new Date("2026-12-07T12:00:00Z"))).toBe("7 december 2026");
  });

  it("använder svensk tid: sent 31 december i UTC är redan 1 januari i Stockholm", () => {
    expect(formatDatum(new Date("2026-12-31T23:30:00Z"))).toBe("1 januari 2027");
  });

  it("hanterar sommartid: sent 1 juli i UTC är redan 2 juli i Stockholm", () => {
    expect(formatDatum(new Date("2026-07-01T22:30:00Z"))).toBe("2 juli 2026");
  });
});
