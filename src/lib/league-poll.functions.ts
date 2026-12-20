import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { leagueVoteSchema } from "./league-poll";

export const getLeaguePollState = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { leaguePollState } = await import("./league-poll.server");
  return leaguePollState(context.userId);
});
export const saveLeagueVote = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((d: unknown) => leagueVoteSchema.parse(d)).handler(async ({ data, context }) => {
  const { castLeagueVote, leaguePollShares } = await import("./league-poll.server");
  await castLeagueVote(context.userId, data.choice);
  return { ok: true, shares: await leaguePollShares() };
});
export const closeLeaguePoll = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { closeLeaguePollFor } = await import("./league-poll.server");
  await closeLeaguePollFor(context.userId);
  return { ok: true };
});
export const getLeaguePollTotals = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: admin, error: roleError } = await context.supabase.rpc("is_current_user_admin");
  if (roleError || admin !== true) throw new Error("Forbidden");
  const { data, error } = await context.supabase.rpc("league_poll_totals");
  if (error) { console.error("league-poll-totals", error); throw new Error("Could not load votes."); }
  return data ?? [];
});
/** Public on purpose: the league page shows how the club is leaning, as percentages only. */
export const getLeaguePollShares = createServerFn({ method: "GET" }).handler(async () => {
  const { leaguePollShares } = await import("./league-poll.server");
  return leaguePollShares();
});
