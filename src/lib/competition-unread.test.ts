import { describe, expect, it } from "vitest";
import { hasUnseenCompetitions, mergeSeenCompetitions, readSeenCompetitions } from "./competition-unread";

const now = new Date("2026-11-28T20:00:00Z");
const pozo = { id: "pozo", starts_at: "2026-11-29T10:00:00Z", ends_at: null };

describe("competition unread alert", () => {
  it("alerts for an upcoming competition that has not been viewed", () => {
    expect(hasUnseenCompetitions([pozo], [], now)).toBe(true);
  });
  it("clears after the competitions list is viewed", () => {
    expect(hasUnseenCompetitions([pozo], mergeSeenCompetitions([], [pozo]), now)).toBe(false);
  });
  it("returns when another competition is posted", () => {
    expect(hasUnseenCompetitions([pozo, { ...pozo, id: "americana" }], [pozo.id], now)).toBe(true);
  });
  it("does not alert for past competitions", () => {
    expect(hasUnseenCompetitions([{ ...pozo, starts_at: "2026-11-27T10:00:00Z" }], [], now)).toBe(false);
  });
  it("includes currently running competitions", () => {
    expect(hasUnseenCompetitions([{ ...pozo, starts_at: "2026-11-28T19:00:00Z" }], [], now)).toBe(true);
  });
  it("recovers from unavailable or malformed saved state", () => {
    expect(readSeenCompetitions("invalid")).toEqual([]);
    expect(readSeenCompetitions('["pozo",12]')).toEqual(["pozo"]);
  });
});