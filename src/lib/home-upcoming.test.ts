import { describe, expect, it } from "vitest";
import { homeUpcomingMatches } from "./home-upcoming";

describe("Home upcoming matches", () => {
  const now = Date.parse("2026-12-23T18:00:00Z");
  const event = (id: string, starts_at: string, iAmParticipant = true, status = "open") => ({ id, starts_at, iAmParticipant, status });
  it("includes hosted/joined games, excluding uninvolved and cancelled games", () => {
    expect(homeUpcomingMatches([
      event("hosted", "2026-12-24T09:00:00Z"), event("joined", "2026-12-24T11:00:00Z"),
      event("other", "2026-12-24T09:00:00Z", false), event("cancelled", "2026-12-24T09:00:00Z", true, "cancelled"),
    ], now).map((e) => e.id)).toEqual(["hosted", "joined"]);
  });
  it("excludes passed games and returns nothing for no upcoming matches", () => {
    expect(homeUpcomingMatches([event("past", "2026-12-23T17:00:00Z"), event("now", "2026-12-23T18:00:00Z")], now)).toEqual([]);
    expect(homeUpcomingMatches([], now)).toEqual([]);
  });
  it("sorts upcoming games chronologically", () => {
    expect(homeUpcomingMatches([event("later", "2026-12-25T09:00:00Z"), event("first", "2026-12-24T09:00:00Z")], now).map((e) => e.id)).toEqual(["first", "later"]);
  });
});