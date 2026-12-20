import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { leagueVoteSchema } from "./league-poll";

export const getLeagueVote = createServerFn({ method: "GET" }).handler(async () => {
  const { readLeagueVote } = await import("./league-poll.server");
  return readLeagueVote();
});
export const saveLeagueVote = createServerFn({ method: "POST" }).inputValidator((d: unknown) => leagueVoteSchema.parse(d)).handler(async ({ data }) => {
  const { writeLeagueVote } = await import("./league-poll.server");
  return writeLeagueVote(data);
});
export const getLeaguePollTotals = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: admin, error: roleError } = await context.supabase.rpc("is_current_user_admin");
  if (roleError || admin !== true) throw new Error("Forbidden");
  const { data, error } = await context.supabase.rpc("league_poll_totals");
  if (error) { console.error("league-poll-totals", error); throw new Error("Could not load votes."); }
  return data ?? [];
});