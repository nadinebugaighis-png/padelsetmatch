import { describe, expect, it } from "vitest";
import { friendlyError } from "@/lib/friendly-error";

describe("friendlyError", () => {
  it("keeps the app's own wording", () => {
    expect(friendlyError("This match is full")).toBe("This match is full");
    expect(friendlyError("Add a name, a club and a start date.")).toBe("Add a name, a club and a start date.");
  });
  it("never shows database wording to a player", () => {
    expect(friendlyError('new row violates row-level security policy for table "match_events"')).toBe("You can't do that here.");
    expect(friendlyError('duplicate key value violates unique constraint "x_key"')).toBe("That's already saved.");
    expect(friendlyError('null value in column "club_name" violates not-null constraint')).toBe("Something went wrong. Please try again.");
  });
  it("explains a lost connection", () => {
    expect(friendlyError("Failed to fetch")).toBe("No connection. Check your signal and try again.");
    expect(friendlyError("Load failed", "es")).toBe("Sin conexión. Revisa tu cobertura e inténtalo de nuevo.");
  });
  it("asks to sign in again when the session ended", () => {
    expect(friendlyError("JWT expired", "fr")).toBe("Ta session est terminée. Reconnecte-toi.");
  });
});
