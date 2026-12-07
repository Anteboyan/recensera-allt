import { describe, expect, it } from "vitest";

import { isProtectedPath } from "@/lib/kontrollrum-vagar";

describe("isProtectedPath", () => {
  it.each(["/kontrollrum", "/kontrollrum/saker", "/kontrollrum/saker/ny"])("skyddar %s", (path) => {
    expect(isProtectedPath(path)).toBe(true);
  });

  it.each([
    "/",
    "/kontrollrummet",
    "/kontrollrum/logga-in",
    "/kontrollrum/auth/bekrafta",
    "/kontrollrum/auth/fel",
    "/kontrollrum/auth/ingen-tillgang",
  ])("släpper igenom %s", (path) => {
    expect(isProtectedPath(path)).toBe(false);
  });

  it("räknar inte vägar som bara börjar likadant som undantag", () => {
    expect(isProtectedPath("/kontrollrum/logga-inx")).toBe(true);
    expect(isProtectedPath("/kontrollrum/authx")).toBe(true);
  });
});
