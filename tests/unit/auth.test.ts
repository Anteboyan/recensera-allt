import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ rpc }),
}));

const { isAdmin } = await import("@/lib/auth");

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
