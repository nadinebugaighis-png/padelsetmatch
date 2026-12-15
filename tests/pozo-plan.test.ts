import { describe, expect, it } from "vitest";
import { courtsForCapacity, eventMinutes, pozoPlan, roundStarts, roundsThatFit, seatsByCourt, structuredFormat } from "@/lib/pozo-plan";

describe("pozo structure", () => {
  it("puts four players on each court", () => {
    expect(pozoPlan({ capacity: 16, signedUp: 0, minutes: 120 })).toMatchObject({ courts: 4, places: 16 });
    expect(pozoPlan({ capacity: 12, signedUp: 0, minutes: 120 }).courts).toBe(3);
  });
  it("needs at least two courts", () => {
    expect(courtsForCapacity(4)).toBe(2);
    expect(pozoPlan({ capacity: 16, signedUp: 7, minutes: 120 }).canPlay).toBe(false);
    expect(pozoPlan({ capacity: 16, signedUp: 8, minutes: 120 }).canPlay).toBe(true);
  });
  it("fits 15 minute rounds with 3 minutes to change courts", () => {
    expect(roundsThatFit(90)).toBe(5);
    expect(roundsThatFit(120)).toBe(6);
    expect(roundsThatFit(150)).toBe(8);
  });
  it("says how many players open the next court", () => {
    expect(pozoPlan({ capacity: 16, signedUp: 11, minutes: 120 })).toMatchObject({ readyCourts: 2, toNextCourt: 1, full: false });
    expect(pozoPlan({ capacity: 16, signedUp: 12, minutes: 120 })).toMatchObject({ readyCourts: 3, toNextCourt: 4 });
    expect(pozoPlan({ capacity: 16, signedUp: 16, minutes: 120 })).toMatchObject({ readyCourts: 4, toNextCourt: 0, full: true });
  });
  it("times each round from the start", () => {
    const starts = roundStarts("2026-12-20T18:00:00.000Z", 3).map((d) => d.toISOString().slice(11, 16));
    expect(starts).toEqual(["18:00", "18:18", "18:36"]);
  });
  it("fills places court by court in sign-up order", () => {
    expect(seatsByCourt(["a", "b", "c", "d", "e"], 2)).toEqual([["a", "b", "c", "d"], ["e", null, null, null]]);
  });
  it("reads the length from start and end, two hours when unknown", () => {
    expect(eventMinutes("2026-12-20T18:00:00Z", "2026-12-20T19:30:00Z")).toBe(90);
    expect(eventMinutes("2026-12-20T18:00:00Z", null)).toBe(120);
    expect(eventMinutes("2026-12-01T18:00:00Z", "2027-02-01T18:00:00Z")).toBe(120);
  });
  it("only structures pozos and americanas", () => {
    expect(structuredFormat("pozo")).toBe("pozo");
    expect(structuredFormat("league")).toBeNull();
  });
});
