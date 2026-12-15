// Fields any player (not just the host) may change on a match listed on Play.
export const PLAYER_EDITABLE_FIELDS = [
  "starts_at",
  "time_tbd",
  "duration_minutes",
  "club_name",
  "club_address",
  "club_place_id",
  "club_lat",
  "club_lng",
  "city",
  "country",
  "level_min",
  "level_max",
  "level_lo",
  "level_hi",
  "note",
] as const;

export function pickPlayerEditable(patch: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of PLAYER_EDITABLE_FIELDS) if (k in patch && patch[k] !== undefined) out[k] = patch[k];
  return out;
}

// Players already in the match may edit it, except a cancelled one.
// (The server function checks the caller is a participant before this runs.)
export function nonHostCanEdit(status: string | null | undefined): boolean {
  return status !== "cancelled";
}
