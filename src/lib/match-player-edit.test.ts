import { describe, expect, it } from "vitest";
import { nonHostCanEdit, pickPlayerEditable } from "./match-player-edit";

describe("match editing by a player who is not the host", () => {
  it("refuses a cancelled match", () => {
    expect(nonHostCanEdit("cancelled")).toBe(false);
    expect(nonHostCanEdit("open")).toBe(true);
    expect(nonHostCanEdit("full")).toBe(true);
  });

  it("only lets through where, when, level and note", () => {
    const picked = pickPlayerEditable({
      starts_at: "2026-12-05T18:00:00.000Z",
      club_name: "La Moraleja",
      level_min: 3,
      note: "bring spare balls",
      gender_rule: "women_only",
      status: "cancelled",
      is_class: true,
      host_profile_id: "someone-else",
    });
    expect(picked).toEqual({
      starts_at: "2026-12-05T18:00:00.000Z",
      club_name: "La Moraleja",
      level_min: 3,
      note: "bring spare balls",
    });
    expect("gender_rule" in picked).toBe(false);
    expect("status" in picked).toBe(false);
  });
});
