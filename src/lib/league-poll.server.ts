import { leaguePollAccess, leagueShares, type LeagueChoice, type LeagueShare } from "./league-poll";

async function player(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("profiles")
    .select("id, created_at, league_poll_closed_at").eq("user_id", userId).maybeSingle();
  if (error) throw new Error("Please try again.");
  return { supabaseAdmin, profile: data };
}

/** Whether to ask this player now: a week after joining, once, never after a vote or a close. */
export async function leaguePollState(userId: string) {
  const { supabaseAdmin, profile } = await player(userId);
  if (!profile) return leaguePollAccess({ hasProfile: false, joinedAt: null, voted: false, closed: false }, Date.now());
  const { data: vote, error } = await supabaseAdmin.from("league_poll_votes")
    .select("id").eq("profile_id", profile.id).limit(1).maybeSingle();
  if (error) throw new Error("Please try again.");
  const joined = Date.parse(profile.created_at);
  return leaguePollAccess({ hasProfile: true, joinedAt: Number.isFinite(joined) ? joined : null, voted: !!vote, closed: !!profile.league_poll_closed_at }, Date.now());
}

/** Closing without voting is final: the question does not come back. */
export async function closeLeaguePollFor(userId: string) {
  const { supabaseAdmin, profile } = await player(userId);
  if (!profile || profile.league_poll_closed_at) return;
  const { error } = await supabaseAdmin.from("profiles")
    .update({ league_poll_closed_at: new Date().toISOString() }).eq("id", profile.id);
  if (error) throw new Error("Please try again.");
}

/** One vote per player; the database ignores a second one. */
export async function castLeagueVote(userId: string, choice: LeagueChoice) {
  const { supabaseAdmin, profile } = await player(userId);
  if (!profile) throw new Error("Finish your profile to vote.");
  const key = `player:${profile.id}`;
  const { error } = await supabaseAdmin.rpc("save_league_poll_vote", {
    _key: key, _profile: profile.id, _choice: choice, _source: "app", _rate: key,
  });
  if (error) throw new Error("Vote not saved. Please try again shortly.");
}

/** Shares for players and the public page: percentages only, and nothing at all if the read fails. */
export async function leaguePollShares(): Promise<LeagueShare[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("league_poll_totals");
  if (error) { console.error("league-poll-shares", error); return []; }
  return leagueShares(data ?? []);
}
