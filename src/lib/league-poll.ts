import { z } from "zod";

export const leagueChoices = ["fixed", "individual", "either", "not_now"] as const;
export const leagueVoteSchema = z.object({ choice: z.enum(leagueChoices) });
export type LeagueChoice = typeof leagueChoices[number];
type Tr = (en: string, es: string, fr: string) => string;

export function leagueChoiceLabel(choice: LeagueChoice, tr: Tr) {
  switch (choice) {
    case "fixed": return tr("Fixed pair", "Pareja fija", "Paire fixe");
    case "individual": return tr("Individual entry", "Inscripción individual", "Inscription individuelle");
    case "either": return tr("Either works", "Me valen las dos", "Les deux me conviennent");
    case "not_now": return tr("Not this time", "Esta vez no", "Pas cette fois");
  }
}

/** One short line under the two formats, so the choice is clear without reading rules. */
export function leagueChoiceHint(choice: LeagueChoice, tr: Tr): string | null {
  switch (choice) {
    case "fixed": return tr("Same partner all season", "La misma pareja toda la temporada", "Le même partenaire toute la saison");
    case "individual": return tr("Sign up alone, partners rotate", "Te apuntas solo, las parejas rotan", "Inscription solo, les partenaires tournent");
    default: return null;
  }
}

/** New players are left alone for their first week. */
export const LEAGUE_POLL_WAIT_DAYS = 7;

/** The question is asked once: only a week after joining, and never after a vote or a close. */
export function leaguePollDue(p: { joinedAt: number | null; voted: boolean; closed: boolean }, now: number) {
  if (p.voted || p.closed || p.joinedAt === null) return false;
  return now - p.joinedAt >= LEAGUE_POLL_WAIT_DAYS * 24 * 60 * 60 * 1000;
}

/** Deliberately opening the league allows a first vote, regardless of account age or dismissal. */
export function leaguePollAccess(p: { hasProfile: boolean; joinedAt: number | null; voted: boolean; closed: boolean }, now: number) {
  return {
    show: p.hasProfile && leaguePollDue(p, now),
    canVote: p.hasProfile && !p.voted,
    voted: p.voted,
  };
}

export function leagueVotePercent(votes: number, total: number) { return total > 0 ? Math.round(votes / total * 100) : 0; }


export type LeagueShare = { choice: LeagueChoice; percent: number };

/** Players see shares only, never how many voted. Empty until someone has voted. */
export function leagueShares(rows: { choice: string; votes: number }[]): LeagueShare[] {
  const total = rows.reduce((sum, r) => sum + Number(r.votes), 0);
  if (total <= 0) return [];
  return leagueChoices.map((choice) => ({
    choice,
    percent: leagueVotePercent(rows.filter((r) => r.choice === choice).reduce((s, r) => s + Number(r.votes), 0), total),
  }));
}
