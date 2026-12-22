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

/** One vote per browser from the public link; a repeat keeps the first answer and returns it. */
export async function castWebLeagueVote(token: string, choice: LeagueChoice): Promise<LeagueChoice> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const key = `web:${token}`;
  const { data: existing, error: readError } = await supabaseAdmin.from("league_poll_votes")
    .select("choice").eq("voter_key", key).maybeSingle();
  if (readError) throw new Error("Vote not saved. Please try again shortly.");
  if (existing) return existing.choice as LeagueChoice;
  const { error } = await supabaseAdmin.rpc("save_league_poll_vote", {
    _key: key, _profile: null as unknown as string, _choice: choice, _source: "web", _rate: key,
  });
  if (error) { console.error("league-web-vote", error.message); throw new Error("Vote not saved. Please try again shortly."); }
  return choice;
}

/** Saves who to invite, only for a browser that has voted. The owner is emailed once per new person. */
export async function saveLeagueContactFor(input: { token: string; firstName: string; whatsapp: string; trap?: string | undefined }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { normalizeWhatsapp, leagueChoiceLabel } = await import("./league-poll");
  const key = `web:${input.token}`;
  const whatsapp = normalizeWhatsapp(input.whatsapp);
  if (!whatsapp) throw new Error("Invalid number");
  const { data: vote, error: voteError } = await supabaseAdmin.from("league_poll_votes")
    .select("choice").eq("voter_key", key).maybeSingle();
  if (voteError) throw new Error("Please try again.");
  if (!vote) throw new Error("Vote first.");
  const { data: existing, error: readError } = await supabaseAdmin.from("league_poll_contacts")
    .select("id").eq("voter_key", key).maybeSingle();
  if (readError) throw new Error("Please try again.");
  if (existing) {
    const { error } = await supabaseAdmin.from("league_poll_contacts")
      .update({ first_name: input.firstName, whatsapp, updated_at: new Date().toISOString() }).eq("id", existing.id);
    if (error) throw new Error("Please try again.");
    return;
  }
  const id = crypto.randomUUID();
  const { error } = await supabaseAdmin.from("league_poll_contacts")
    .insert({ id, voter_key: key, first_name: input.firstName, whatsapp, choice: vote.choice });
  // A second tap while the first is on its way hits the unique key: the first one is already saved.
  if (error) { if (error.code === "23505") return; throw new Error("Please try again."); }
  if (input.trap) return; // filled the hidden field: stored, not emailed
  const { notifyOwner } = await import("@lovable.dev/email-js");
  const answer = leagueChoiceLabel(vote.choice as LeagueChoice, (en) => en);
  const result = await notifyOwner(
    { subject: "New league invitation request", text: `Name: ${input.firstName}\nWhatsApp: ${whatsapp}\nAnswer: ${answer}\n\nLeft on the public Amateur League 2027 page. The full list is in Admin.` },
    { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `league-contact-${id}` },
  );
  console.log("owner notification", JSON.stringify({ sent: result.sent }));
}

/** The invitation list is server-only; callers must have confirmed the viewer is an administrator. */
export async function leaguePollContacts() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("league_poll_contacts")
    .select("id, first_name, whatsapp, choice, created_at").order("created_at", { ascending: false }).order("id").limit(500);
  if (error) { console.error("league-poll-contacts", error.message); throw new Error("Could not load the list."); }
  return data ?? [];
}
