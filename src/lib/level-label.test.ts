import { describe, expect, it } from "vitest";
import {
  levelFromRating,
  levelRangeLabel,
  levelRangeRating,
  levelRangeWithRating,
  levelRating,
  playerLevel,
  ratingWord,
  withRating,
} from "./level-label";

const en = (e: string) => e;
const es = (_e: string, s: string) => s;

describe("levelRangeLabel", () => {
  it("shows the daily open games (lowest to advanced band) as All levels", () => {
    expect(levelRangeLabel("just starting", "advanced", en)).toBe("All levels");
    expect(levelRangeLabel("just starting", "advanced", es)).toBe("Todos los niveles");
  });
  it("keeps a narrower range readable in Playtomic wording", () => {
    expect(levelRangeLabel("intermediate", "advanced", en)).toBe("Intermediate High to Intermediate Advanced");
    expect(levelRangeLabel("just starting", "intermediate", es)).toBe("Iniciación a Intermedio alto");
  });
});

describe("Playtomic bands", () => {
  it("uses Playtomic's published band numbers", () => {
    expect(levelRating("just starting")).toBe("0–2.4");
    expect(levelRating("casual")).toBe("2.5–3.4");
    expect(levelRating("intermediate")).toBe("3.5–4.4");
    expect(levelRating("advanced")).toBe("4.5–5.4");
    expect(levelRating("competitive")).toBe("5.5+");
  });
  it("names each exact number with Playtomic's wording", () => {
    expect(ratingWord(0.5, en)).toBe("Initiation");
    expect(ratingWord(1.2, en)).toBe("Beginner");
    expect(ratingWord(2.0, en)).toBe("Initiation Intermediate");
    expect(ratingWord(3.4, en)).toBe("Intermediate");
    expect(ratingWord(3.5, en)).toBe("Intermediate High");
    expect(ratingWord(4.5, es)).toBe("Intermedio avanzado");
    expect(ratingWord(5.5, es)).toBe("Competición");
  });
  it("files an exact number into the right band for match rules", () => {
    expect(levelFromRating(2.4)).toBe("just starting");
    expect(levelFromRating(2.5)).toBe("casual");
    expect(levelFromRating(4.4)).toBe("intermediate");
    expect(levelFromRating(5.4)).toBe("advanced");
    expect(levelFromRating(5.5)).toBe("competitive");
  });
  it("shows only the player's chosen number, retaining a range only when unset", () => {
    expect(playerLevel("intermediate", 3.5, en)).toBe("3.5");
    expect(playerLevel("intermediate", 3.8, es)).toBe("3.8");
    expect(playerLevel("just starting", 0, en)).toBe("0.0");
    expect(playerLevel("intermediate", null, es)).toBe("3.5–4.4");
    expect(withRating("Intermedio", "casual")).toBe("Intermedio · 2.5–3.4");
  });
  it("covers a match's whole range and keeps All levels plain", () => {
    expect(levelRangeRating("intermediate", "advanced")).toBe("3.5–5.4");
    expect(levelRangeRating("advanced", "competitive")).toBe("4.5+");
    expect(levelRangeWithRating("just starting", "advanced", es)).toBe("Todos los niveles");
  });
});

import { matchLevelFields, matchLevelLabel, matchLevelStart, ratingInMatch } from "./level-label";

describe("exact match ranges", () => {
  it("saves the chosen numbers and keeps the bands in step", () => {
    expect(matchLevelFields(2.7, 3.6)).toEqual({ level_min: "casual", level_max: "intermediate", level_lo: 2.7, level_hi: 3.6 });
    expect(matchLevelFields(3, 4)).toEqual({ level_min: "casual", level_max: "intermediate", level_lo: 3, level_hi: 4 });
  });
  it("treats the whole scale as all levels, with no numbers saved", () => {
    expect(matchLevelFields(0, 7)).toEqual({ level_min: "just starting", level_max: "competitive", level_lo: null, level_hi: null });
  });
  it("shows the exact numbers with Playtomic words", () => {
    expect(matchLevelLabel({ level_min: "casual", level_max: "intermediate", level_lo: 2.7, level_hi: 3.6 }, en)).toBe("Intermediate to Intermediate High · 2.7–3.6");
    expect(matchLevelLabel({ level_min: "casual", level_max: "casual", level_lo: "3.0", level_hi: "3.4" }, es)).toBe("Intermedio · 3.0–3.4");
  });
  it("keeps older games on their band wording", () => {
    expect(matchLevelLabel({ level_min: "just starting", level_max: "advanced" }, en)).toBe("All levels");
    expect(matchLevelLabel({ level_min: "intermediate", level_max: "intermediate" }, en)).toBe("Intermediate High · 3.5–4.4");
  });
  it("opens an older game at its band numbers and an all-levels game at the full scale", () => {
    expect(matchLevelStart({ level_min: "intermediate", level_max: "advanced" })).toEqual([3.5, 5.4]);
    expect(matchLevelStart({ level_min: "casual", level_max: "advanced" })).toEqual([0, 7]);
    expect(matchLevelStart({ level_min: "casual", level_max: "intermediate", level_lo: 2.7, level_hi: 3.6 })).toEqual([2.7, 3.6]);
  });
  it("checks a player's number against the exact range", () => {
    const m = { level_lo: 2.7, level_hi: 3.6 };
    expect(ratingInMatch(m, 3.6)).toBe(true);
    expect(ratingInMatch(m, 3.7)).toBe(false);
    expect(ratingInMatch({ level_min: "casual" }, 3)).toBeNull();
  });
});
