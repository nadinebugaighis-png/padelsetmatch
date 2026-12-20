import { describe, it, expect } from "vitest";
import { leagueVoteSchema, leagueChoices, leagueVotePercent } from "./league-poll";
describe("league poll", () => {
  it("accepts the four choices from both voting surfaces", () => {
    for (const choice of leagueChoices) for (const source of ["app", "web"]) expect(leagueVoteSchema.parse({ choice, source })).toEqual({ choice, source });
  });
  it("rejects invalid formats and sources", () => {
    expect(leagueVoteSchema.safeParse({ choice: "singles", source: "web" }).success).toBe(false);
    expect(leagueVoteSchema.safeParse({ choice: "fixed", source: "unknown" }).success).toBe(false);
  });
  it("shows the share of all responses, including not this time", () => {
    expect(leagueVotePercent(3, 4)).toBe(75);
    expect(leagueVotePercent(0, 0)).toBe(0);
  });
});