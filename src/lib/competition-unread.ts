import { competitionPhase } from "./competitions";

export type CompetitionNotice = { id: string; starts_at: string; ends_at: string | null };

export function hasUnseenCompetitions(rows: CompetitionNotice[], seen: string[], now = new Date()): boolean {
  const ids = new Set(seen);
  return rows.some((row) => !ids.has(row.id) && competitionPhase(row.starts_at, row.ends_at, now) !== "past");
}

export function readSeenCompetitions(raw: string | null): string[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string").slice(-500) : [];
  } catch { return []; }
}

export function mergeSeenCompetitions(seen: string[], rows: CompetitionNotice[]): string[] {
  return [...new Set([...seen, ...rows.map((row) => row.id)])].slice(-500);
}