import { z } from "zod";

export const LEAGUE_POLL_URL = "https://padelsetmatch.com/league-poll";
export const leagueChoices = ["fixed", "individual", "either", "not_now"] as const;
export const leagueVoteSchema = z.object({ choice: z.enum(leagueChoices), source: z.enum(["app", "web"]) });
export type LeagueChoice = typeof leagueChoices[number];
export function leagueChoiceLabel(choice: LeagueChoice, tr: (en: string, es: string, fr: string) => string) {
  switch (choice) {
    case "fixed": return tr("Fixed pair", "Pareja fija", "Paire fixe");
    case "individual": return tr("Individual entry", "Inscripción individual", "Inscription individuelle");
    case "either": return tr("Either works", "Me valen las dos", "Les deux me conviennent");
    case "not_now": return tr("Not this time", "Esta vez no", "Pas cette fois");
  }
}

export function leagueVotePercent(votes: number, total: number) { return total > 0 ? Math.round(votes / total * 100) : 0; }