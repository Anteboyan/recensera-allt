import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
const getClaims = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ rpc, auth: { getClaims } }),
}));

// redirect() i Next kastar ett fel för att avbryta renderingen. Samma sak här.
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));

vi.mock("next/server", () => ({ connection: async () => {} }));

const { isAdmin, requireAdmin } = await import("@/lib/auth");

describe("isAdmin", () => {
  beforeEach(() => rpc.mockReset());

  it("är sant när databasen svarar sant", async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    await expect(isAdmin()).resolves.toBe(true);
    expect(rpc).toHaveBeenCalledWith("is_admin");
  });

  it("är falskt när databasen svarar falskt", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    await expect(isAdmin()).resolves.toBe(false);
  });

  it("är falskt om svaret saknas", async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    await expect(isAdmin()).resolves.toBe(false);
  });

  it("kastar ett fel när databasen svarar med fel", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "permission denied" } });
    await expect(isAdmin()).rejects.toThrow("Kunde inte kontrollera admin: permission denied");
  });
});

describe("requireAdmin", () => {
  beforeEach(() => {
    rpc.mockReset();
    getClaims.mockReset();
  });

  it("skickar den som inte är inloggad till inloggningen", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT /kontrollrum/logga-in");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("skickar till inloggningen när token inte går att verifiera", async () => {
    getClaims.mockResolvedValue({ data: null, error: { message: "invalid JWT" } });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT /kontrollrum/logga-in");
  });

  it("skickar inloggad icke-admin till ingen-tillgång", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } }, error: null });
    rpc.mockResolvedValue({ data: false, error: null });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT /kontrollrum/auth/ingen-tillgang");
  });

  it("släpper igenom admin och ger tillbaka claims", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } }, error: null });
    rpc.mockResolvedValue({ data: true, error: null });
    await expect(requireAdmin()).resolves.toEqual({ sub: "u1" });
  });
});
