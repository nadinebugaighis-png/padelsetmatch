import { getCookie, getRequestHeader, getRequestIP, getRequestUrl, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { leagueVoteSchema, type LeagueChoice } from "./league-poll";

async function hash(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function voter(create: boolean) {
  setResponseHeader("Cache-Control", "private, no-store");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const bearer = getRequestHeader("authorization");
  if (bearer?.startsWith("Bearer ")) {
    const { data, error } = await supabaseAdmin.auth.getUser(bearer.slice(7));
    if (error || !data.user) throw new Error("Please sign in again.");
    const { data: profile, error: profileError } = await supabaseAdmin.from("profiles").select("id").eq("user_id", data.user.id).maybeSingle();
    if (profileError) throw new Error("Please try again.");
    if (profile) return { key: `player:${profile.id}`, profileId: profile.id };
  }
  let token = getCookie("league-poll-voter");
  if (!token || !/^[0-9a-f-]{36}$/i.test(token)) {
    if (!create) return null;
    token = crypto.randomUUID();
    setCookie("league-poll-voter", token, { httpOnly: true, secure: true, sameSite: "none", path: "/", maxAge: 60 * 60 * 24 * 120 });
  }
  return { key: await hash(token), profileId: null };
}

export async function readLeagueVote(): Promise<LeagueChoice | null> {
  const identity = await voter(false);
  if (!identity) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("league_poll_votes").select("choice").eq("voter_key", identity.key).maybeSingle();
  if (error) throw new Error("Could not load your vote. Please try again.");
  return data ? leagueVoteSchema.shape.choice.parse(data.choice) : null;
}

export async function writeLeagueVote(data: { choice: LeagueChoice; source: "app" | "web" }) {
  const origin = getRequestHeader("origin");
  if (getRequestHeader("sec-fetch-site") === "cross-site" || (origin && new URL(origin).host !== getRequestUrl().host)) {
    throw new Error("Please open the poll and try again.");
  }
  const identity = await voter(true);
  if (!identity) throw new Error("Please try again.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // Only a hashed daily network key is retained, never a raw address.
  const address = getRequestIP({ xForwardedFor: true }) ?? identity.key;
  const rate = await hash(`${new Date().toISOString().slice(0, 10)}:${address}`);
  const { error } = await supabaseAdmin.rpc("save_league_poll_vote", {
    _key: identity.key, _profile: identity.profileId!, _choice: data.choice, _source: data.source, _rate: rate,
  });
  if (error) throw new Error("Vote not saved. Please try again shortly.");
  return data.choice;
}