import { describe, expect, it } from "vitest";
import { isNewAccount } from "@/lib/first-days";

describe("how-it-works guide is only for a player's first days", () => {
  const now = new Date("2026-12-20T20:00:00Z");
  it("counts an account created today as new", () => {
    expect(isNewAccount("2026-12-20T09:00:00Z", now)).toBe(true);
  });
  it("does not count a returning member as new", () => {
    expect(isNewAccount("2026-07-02T09:00:00Z", now)).toBe(false);
    expect(isNewAccount("2026-12-17T19:59:00Z", now)).toBe(false);
  });
  it("never treats a missing or unreadable date as new", () => {
    expect(isNewAccount(null, now)).toBe(false);
    expect(isNewAccount("nonsense", now)).toBe(false);
  });
});
