import { describe, expect, it } from "vitest";

import { loginLinkTarget } from "@/lib/inloggning-adress";

const LOKAL = "http://localhost:3000";

describe("loginLinkTarget", () => {
  it("använder grenens fasta adress på en förhandsadress", () => {
    const env = {
      VERCEL_ENV: "preview",
      VERCEL_BRANCH_URL: "recensera-allt-git-etapp-5-testmiljo-team.vercel.app",
      VERCEL_PROJECT_PRODUCTION_URL: "recensera-allt.vercel.app",
    };
    expect(loginLinkTarget(env, LOKAL)).toBe(
      "https://recensera-allt-git-etapp-5-testmiljo-team.vercel.app/kontrollrum/auth/bekrafta",
    );
  });

  it("använder den skarpa adressen skarpt", () => {
    const env = {
      VERCEL_ENV: "production",
      VERCEL_BRANCH_URL: "recensera-allt-git-main-team.vercel.app",
      VERCEL_PROJECT_PRODUCTION_URL: "recensera-allt.vercel.app",
    };
    expect(loginLinkTarget(env, LOKAL)).toBe(
      "https://recensera-allt.vercel.app/kontrollrum/auth/bekrafta",
    );
  });

  it("använder adressen i anropet lokalt", () => {
    expect(loginLinkTarget({}, LOKAL)).toBe("http://localhost:3000/kontrollrum/auth/bekrafta");
  });

  it("faller tillbaka på anropet om Vercels adress saknas", () => {
    expect(loginLinkTarget({ VERCEL_ENV: "preview" }, LOKAL)).toBe(
      "http://localhost:3000/kontrollrum/auth/bekrafta",
    );
  });

  it("tar bort snedstreck i slutet av adressen", () => {
    expect(loginLinkTarget({}, "http://localhost:3000/")).toBe(
      "http://localhost:3000/kontrollrum/auth/bekrafta",
    );
  });
});
