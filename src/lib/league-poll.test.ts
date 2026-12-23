import { describe, it, expect } from "vitest";
import { leagueVoteSchema, leagueChoices, leagueVotePercent, leaguePollDue, leaguePollAccess, leagueShares, webVoteSchema, leagueContactSchema, normalizeWhatsapp, parseWebVote, invitationOffered } from "./league-poll";

const DAY = 24 * 60 * 60 * 1000;
const now = Date.parse("2026-12-20T12:00:00Z");

describe("league poll", () => {
  it("lets a new player vote voluntarily without showing the automatic question", () => {
    expect(leaguePollAccess({ hasProfile: true, joinedAt: now, voted: false, closed: false }, now)).toEqual({ show: false, canVote: true, voted: false, homeVisible: true });
  });
  it("lets a player who closed the automatic question vote in the league details", () => {
    expect(leaguePollAccess({ hasProfile: true, joinedAt: now - 30 * DAY, voted: false, closed: true }, now)).toEqual({ show: false, canVote: true, voted: false, homeVisible: false });
  });
  it("does not offer another vote to an existing voter", () => {
    expect(leaguePollAccess({ hasProfile: true, joinedAt: now - 30 * DAY, voted: true, closed: false }, now)).toEqual({ show: false, canVote: false, voted: true, homeVisible: false });
  });
  it("does not offer voting without a player profile", () => {
    expect(leaguePollAccess({ hasProfile: false, joinedAt: null, voted: false, closed: false }, now)).toEqual({ show: false, canVote: false, voted: false, homeVisible: false });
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

const TOKEN = "3f0c2c5e-8a41-4d0b-9a57-2f6f1f0f7c11";
describe("league voting from the public link", () => {
  it("accepts a vote with a device token and one of the four choices only", () => {
    expect(webVoteSchema.safeParse({ token: TOKEN, choice: "fixed" }).success).toBe(true);
    expect(webVoteSchema.safeParse({ token: "me", choice: "fixed" }).success).toBe(false);
    expect(webVoteSchema.safeParse({ token: TOKEN, choice: "singles" }).success).toBe(false);
  });
  it("reads WhatsApp numbers the way people type them", () => {
    expect(normalizeWhatsapp("620 296 060")).toBe("+34620296060");
    expect(normalizeWhatsapp("+34 620-296-060")).toBe("+34620296060");
    expect(normalizeWhatsapp("0044 7700 900123")).toBe("+447700900123");
    expect(normalizeWhatsapp("call me")).toBeNull();
    expect(normalizeWhatsapp("12345")).toBeNull();
  });
  it("needs a first name and a real number for the invitation list", () => {
    expect(leagueContactSchema.safeParse({ token: TOKEN, firstName: " Ana ", whatsapp: "620296060" }).success).toBe(true);
    expect(leagueContactSchema.safeParse({ token: TOKEN, firstName: "  ", whatsapp: "620296060" }).success).toBe(false);
    expect(leagueContactSchema.safeParse({ token: TOKEN, firstName: "Ana", whatsapp: "abc" }).success).toBe(false);
  });
  it("remembers a browser's vote and ignores unreadable saved data", () => {
    expect(parseWebVote(JSON.stringify({ token: TOKEN, choice: "either", contact: true }))).toEqual({ token: TOKEN, choice: "either", contact: true });
    expect(parseWebVote(JSON.stringify({ token: TOKEN, choice: "singles" }))).toEqual({ token: TOKEN, choice: null, contact: false });
    expect(parseWebVote("{oops")).toBeNull();
    expect(parseWebVote(null)).toBeNull();
  });
  it("offers the invitation only after a yes-type vote, and only once", () => {
    expect(invitationOffered({ token: TOKEN, choice: null, contact: false })).toBe(false);
    expect(invitationOffered({ token: TOKEN, choice: "fixed", contact: false })).toBe(true);
    expect(invitationOffered({ token: TOKEN, choice: "not_now", contact: false })).toBe(false);
    expect(invitationOffered({ token: TOKEN, choice: "fixed", contact: true })).toBe(false);
  });
});
