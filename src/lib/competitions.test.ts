import { describe, expect, it } from "vitest";
import { canEditCompetition, canJoinCompetition, canRegisterInApp, canUseCompetitionChat, clampCompetitionCapacity, competitionPhase } from "./competitions";

describe("event editing", () => {
  it("lets the organiser edit their own pozo", () => {
    expect(canEditCompetition("organiser", "organiser", false)).toBe(true);
  });
  it("does not let another player edit the pozo", () => {
    expect(canEditCompetition("organiser", "other-player", false)).toBe(false);
    expect(canEditCompetition("organiser", null, false)).toBe(false);
  });
  it("preserves admin editing access", () => {
    expect(canEditCompetition("organiser", "admin", true)).toBe(true);
  });
});

describe("competition group chat access", () => {
  const event = { creator_profile_id: "organiser", hosted: false, in_app_signup: true };
  it("opens the chat for the organiser", () => {
    expect(canUseCompetitionChat(event, "organiser", false)).toBe(true);
  });
  it("opens the chat for a joined player", () => {
    expect(canUseCompetitionChat(event, "joined-player", true)).toBe(true);
  });
  it("keeps signed-out and non-joined players out", () => {
    expect(canUseCompetitionChat(event, null, false)).toBe(false);
    expect(canUseCompetitionChat(event, "other-player", false)).toBe(false);
  });
  it("does not add chat to announcement-only events", () => {
    expect(canUseCompetitionChat({ ...event, in_app_signup: false }, "organiser", false)).toBe(false);
  });
});

describe("competitionPhase", () => {
  const now = new Date("2026-11-21T12:00:00Z");
  it("is upcoming before the start", () => {
    expect(competitionPhase("2026-11-22T10:00:00Z", null, now)).toBe("upcoming");
  });
  it("is live between start and end", () => {
    expect(competitionPhase("2026-11-01T10:00:00Z", "2026-11-29T20:00:00Z", now)).toBe("live");
  });
  it("is past after the end", () => {
    expect(competitionPhase("2026-11-01T10:00:00Z", "2026-11-02T20:00:00Z", now)).toBe("past");
  });
});

describe("competition sign-up", () => {
  it("takes sign-ups in the app when PadelSetMatch hosts it", () => {
    expect(canRegisterInApp({ hosted: true })).toBe(true);
    expect(canRegisterInApp({ hosted: false })).toBe(false);
  });
  it("takes sign-ups in the app when a player organiser turns it on", () => {
    expect(canRegisterInApp({ hosted: false, in_app_signup: true })).toBe(true);
    expect(canRegisterInApp({ hosted: false, in_app_signup: false })).toBe(false);
  });
  it("keeps the player limit between 4 and 128", () => {
    expect(clampCompetitionCapacity(2)).toBe(4);
    expect(clampCompetitionCapacity(200)).toBe(128);
    expect(clampCompetitionCapacity(12)).toBe(12);
  });
});

describe("closing competition sign-ups", () => {
  const event = { hosted: false, in_app_signup: true, capacity: 16, signup_closed_at: null };
  it("accepts a new player while open with 15 of 16 places taken", () => {
    expect(canJoinCompetition(event, 15)).toBe(true);
  });
  it("rejects a new player when the organiser closes sign-ups, even with places left", () => {
    expect(canJoinCompetition({ ...event, signup_closed_at: "2026-12-01T16:00:00Z" }, 8)).toBe(false);
  });
  it("rejects a new player when all 16 places are taken", () => {
    expect(canJoinCompetition(event, 16)).toBe(false);
  });
  it("keeps the chat open for a joined player after sign-ups close", () => {
    expect(canUseCompetitionChat({ creator_profile_id: "organiser", ...event }, "joined-player", true)).toBe(true);
  });
});

import { safeWhatsAppUrl } from "./competitions";
describe("safeWhatsAppUrl", () => {
  it("accepts a WhatsApp group invite link", () => {
    expect(safeWhatsAppUrl("chat.whatsapp.com/AbC123")).toBe("https://chat.whatsapp.com/AbC123");
  });
  it("rejects links that are not WhatsApp", () => {
    expect(safeWhatsAppUrl("https://evil.com/chat.whatsapp.com")).toBeNull();
  });
});
