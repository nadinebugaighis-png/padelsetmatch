import { describe, it, expect } from "vitest";
import { leagueVoteSchema, leagueChoices, leagueVotePercent, leaguePollDue, leaguePollAccess, leagueShares } from "./league-poll";

const DAY = 24 * 60 * 60 * 1000;
const now = Date.parse("2026-12-20T12:00:00Z");

describe("league poll", () => {
  it("lets a new player vote voluntarily without showing the automatic question", () => {
    expect(leaguePollAccess({ hasProfile: true, joinedAt: now, voted: false, closed: false }, now)).toEqual({ show: false, canVote: true, voted: false });
  });
  it("lets a player who closed the automatic question vote in the league details", () => {
    expect(leaguePollAccess({ hasProfile: true, joinedAt: now - 30 * DAY, voted: false, closed: true }, now)).toEqual({ show: false, canVote: true, voted: false });
  });
  it("does not offer another vote to an existing voter", () => {
    expect(leaguePollAccess({ hasProfile: true, joinedAt: now - 30 * DAY, voted: true, closed: false }, now)).toEqual({ show: false, canVote: false, voted: true });
  });
  it("does not offer voting without a player profile", () => {
    expect(leaguePollAccess({ hasProfile: false, joinedAt: null, voted: false, closed: false }, now)).toEqual({ show: false, canVote: false, voted: false });
  });
  it("accepts the four choices and nothing else", () => {
    for (const choice of leagueChoices) expect(leagueVoteSchema.parse({ choice })).toEqual({ choice });
    expect(leagueVoteSchema.safeParse({ choice: "singles" }).success).toBe(false);
  });
  it("waits a week after a player joins", () => {
    expect(leaguePollDue({ joinedAt: now - 6 * DAY, voted: false, closed: false }, now)).toBe(false);
    expect(leaguePollDue({ joinedAt: now - 7 * DAY, voted: false, closed: false }, now)).toBe(true);
    expect(leaguePollDue({ joinedAt: null, voted: false, closed: false }, now)).toBe(false);
  });
  it("never returns after a vote or after closing it", () => {
    expect(leaguePollDue({ joinedAt: now - 30 * DAY, voted: true, closed: false }, now)).toBe(false);
    expect(leaguePollDue({ joinedAt: now - 30 * DAY, voted: false, closed: true }, now)).toBe(false);
  });
  it("shows the share of all responses, including not this time", () => {
    expect(leagueVotePercent(3, 4)).toBe(75);
    expect(leagueVotePercent(0, 0)).toBe(0);
  });
  it("shows players percentages only, in the order of the answers", () => {
    expect(leagueShares([{ choice: "either", votes: 2 }, { choice: "fixed", votes: 1 }])).toEqual([
      { choice: "fixed", percent: 33 }, { choice: "individual", percent: 0 },
      { choice: "either", percent: 67 }, { choice: "not_now", percent: 0 },
    ]);
    expect(leagueShares([])).toEqual([]);
  });
});
