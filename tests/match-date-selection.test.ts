import { describe, expect, it } from "vitest";
import { comingUpAfter, toggleMatchDay } from "../src/lib/match-date-selection";

describe("match date selection", () => {
  const dates = ["2026-10-30", "2026-10-31", "2026-11-1"];
  it("switches from all dates to just the date tapped", () => {
    expect([...toggleMatchDay(new Set(dates), dates[1], dates)]).toEqual(["2026-10-31"]);
  });
  it("keeps individually chosen dates selectable together", () => {
    expect([...toggleMatchDay(new Set([dates[0]]), dates[1], dates)]).toEqual(dates.slice(0, 2));
  });
  it("never leaves the feed with no selected date", () => {
    expect([...toggleMatchDay(new Set([dates[0]]), dates[0], dates)]).toEqual([dates[0]]);
  });
});
describe("coming up on the Play page", () => {
  const days = ["d0", "d1", "d2", "d3"];
  const games = [{ id: "today", day: "d0" }, { id: "friday", day: "d2" }, { id: "saturday", day: "d3" }];
  const dayOf = (g: { day: string }) => g.day;
  it("shows future matches beyond today and tomorrow", () => {
    expect(comingUpAfter(games, new Set(["d0", "d1"]), days, dayOf).map((g) => g.id)).toEqual(["friday", "saturday"]);
  });
  it("adds nothing when all dates are already listed", () => {
    expect(comingUpAfter(games, new Set(days), days, dayOf)).toEqual([]);
  });
  it("only looks past the last chosen day", () => {
    expect(comingUpAfter(games, new Set(["d2"]), days, dayOf).map((g) => g.id)).toEqual(["saturday"]);
  });
});
