import { describe, expect, it } from "vitest";
import { connectAreaOptions, firstCallDay, firstCallQuiet, firstCallRecipients, trustedToday, groupCheckins, matchStartFor, slotStillOpen, upcomingDays, type PlayCheckin } from "./who-can-play";

const row = (p: Partial<PlayCheckin>): PlayCheckin => ({
  id: Math.random().toString(36), profile_id: "a", play_date: "2026-11-22", slot: "evening",
  first_name: "A", photo_url: null, level: null, level_rating: null, mine: false, ...p,
});

describe("who can play", () => {
  it("offers seven days starting today in the viewer's calendar", () => {
    const days = upcomingDays(new Date(2026, 10, 28, 23, 30));
    expect(days).toHaveLength(7);
    expect(days[0]).toBe("2026-11-28");
    expect(days[3]).toBe("2026-12-01");
  });

  it("drops today's morning after midday and afternoon after 17:00", () => {
    const now = new Date(2026, 10, 22, 17, 5);
    expect(slotStillOpen("morning", "2026-11-22", now)).toBe(false);
    expect(slotStillOpen("afternoon", "2026-11-22", now)).toBe(false);
    expect(slotStillOpen("evening", "2026-11-22", now)).toBe(true);
    expect(slotStillOpen("morning", "2026-11-23", now)).toBe(true);
  });

  it("groups players by day and slot, soonest first, viewer first", () => {
    const now = new Date(2026, 10, 22, 9, 0);
    const groups = groupCheckins([
      row({ profile_id: "b", play_date: "2026-11-23", slot: "morning" }),
      row({ profile_id: "a", play_date: "2026-11-22", slot: "evening" }),
      row({ profile_id: "me", play_date: "2026-11-22", slot: "evening", mine: true }),
      row({ profile_id: "c", play_date: "2026-11-22", slot: "morning" }),
      row({ profile_id: "old", play_date: "2026-11-21", slot: "evening" }),
    ], now);
    expect(groups.map((g) => g.key)).toEqual(["2026-11-22|morning", "2026-11-22|evening", "2026-11-23|morning"]);
    expect(groups[1]!.players.map((p) => p.profile_id)).toEqual(["me", "a"]);
    expect(groups[1]!.imIn).toBe(true);
    expect(groups[0]!.imIn).toBe(false);
  });

  it("puts the player's home area first and never repeats it under elsewhere", () => {
    const { mine, elsewhere } = connectAreaOptions(["Spain|Madrid|La Moraleja", "Spain|Madrid|Salamanca"]);
    expect(mine.map((a) => a.key)).toEqual(["area:la moraleja", "area:salamanca & chamberi"]);
    expect(elsewhere.map((a) => a.key)).not.toContain("area:la moraleja");
    expect(elsewhere.map((a) => a.key)).not.toContain("area:salamanca & chamberi");
    expect(elsewhere.map((a) => a.key)).toContain("area:chelsea & battersea");
  });

  it("folds El Soto into La Moraleja for the switcher", () => {
    expect(connectAreaOptions(["Spain|Madrid|El Soto"]).mine).toEqual([{ key: "area:la moraleja", label: "La Moraleja" }]);
  });

  it("defaults to the first neighbourhood even when a club was saved first", () => {
    const { mine } = connectAreaOptions(["Spain|Madrid|Club de Pádel La Moraleja", "Spain|Madrid|La Moraleja", "Spain|Madrid|Alcobendas"]);
    expect(mine.map((a) => a.key)).toEqual(["area:la moraleja", "area:alcobendas", "area:club de padel la moraleja"]);
  });

  it("preserves the player's neighbourhood selection order", () => {
    const { mine } = connectAreaOptions(["Spain|Madrid|Club de Pádel La Moraleja", "Spain|Madrid|Alcobendas", "Spain|Madrid|La Moraleja"]);
    expect(mine[0]?.key).toBe("area:alcobendas");
  });

  it("defaults to the club when it is the player's only community", () => {
    expect(connectAreaOptions(["Spain|Madrid|Club de Pádel La Moraleja"]).mine[0]?.key).toBe("area:club de padel la moraleja");
  });

  it("also puts neighbourhoods before other branded private communities", () => {
    expect(connectAreaOptions(["United Kingdom|London|Padelodontics", "United Kingdom|London|Chelsea & Battersea"]).mine[0]?.key).toBe("area:chelsea & battersea");
  });

  it("suggests a match hour that fits the part of the day", () => {
    expect(matchStartFor("2026-11-24", "morning")).toBe("2026-11-24T10:00");
    expect(matchStartFor("2026-11-24", "afternoon")).toBe("2026-11-24T15:00");
    expect(matchStartFor("2026-11-24", "evening")).toBe("2026-11-24T19:00");
  });
});

describe("first call alert", () => {
  it("announces only players free today or tomorrow", () => {
    expect(firstCallDay("2026-12-22", "2026-12-22")).toBe("today");
    expect(firstCallDay("2026-12-23", "2026-12-22")).toBe("tomorrow");
    expect(firstCallDay("2027-01-01", "2026-12-31")).toBe("tomorrow");
    expect(firstCallDay("2026-12-24", "2026-12-22")).toBeNull();
    expect(firstCallDay("2026-12-21", "2026-12-22")).toBeNull();
  });

  it("tells only members of that community, never the player themselves", () => {
    const players = [
      { id: "me", locations: ["Spain | Madrid | La Moraleja"] },
      { id: "moraleja", locations: ["Spain | Madrid | El Soto"] },
      { id: "both", locations: ["Spain | Madrid | Salamanca", "Spain | Madrid | La Moraleja"] },
      { id: "salamanca", locations: ["Spain | Madrid | Salamanca"] },
      { id: "london", locations: ["United Kingdom | London | Chelsea"] },
      { id: "none", locations: [] },
    ];
    expect(firstCallRecipients(players, "area:la moraleja", "me")).toEqual(["moraleja", "both"]);
  });

  it("keeps phones silent late at night and early in the morning", () => {
    expect(firstCallQuiet(22)).toBe(true);
    expect(firstCallQuiet(7)).toBe(true);
    expect(firstCallQuiet(8)).toBe(false);
    expect(firstCallQuiet(21)).toBe(false);
  });

  it("accepts the player's own calendar day only when it is within a day of the server's", () => {
    const now = new Date("2026-12-22T23:30:00Z");
    expect(trustedToday("2026-12-23", now)).toBe("2026-12-23");
    expect(trustedToday("2026-12-30", now)).toBe("2026-12-22");
    expect(trustedToday(undefined, now)).toBe("2026-12-22");
  });
});
