import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

/** Poster links last one hour, so a removed poster stops opening soon after. */
export const POSTER_LINK_SECONDS = 60 * 60;
const BUCKET = "competition-posters";

/** Short-lived poster links for competitions the signed-in player can see. */
export const getPosterUrls = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ ids: z.array(z.string().uuid()).max(100) }).parse(d))
  .handler(async ({ data, context }) => {
    if (!data.ids.length) return {} as Record<string, string>;
    // Read through the player's own access so hidden or deleted competitions never get a link.
    const { data: rows, error } = await context.supabase
      .from("competitions")
      .select("id, poster_path")
      .in("id", data.ids)
      .not("poster_path", "is", null);
    if (error) throw new Error(error.message);
    const list = (rows ?? []).filter((r): r is { id: string; poster_path: string } => !!r.poster_path);
    if (!list.length) return {} as Record<string, string>;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed } = await supabaseAdmin.storage.from(BUCKET).createSignedUrls(list.map((r) => r.poster_path), POSTER_LINK_SECONDS);
    const byPath = new Map((signed ?? []).filter((s) => s.signedUrl).map((s) => [s.path, s.signedUrl]));
    const out: Record<string, string> = {};
    for (const r of list) {
      const url = byPath.get(r.poster_path);
      if (url) out[r.id] = url;
    }
    return out;
  });

/** Deletes a competition (organiser or admin only) and its poster file with it. */
export const deleteCompetition = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: gone, error } = await context.supabase
      .from("competitions")
      .delete()
      .eq("id", data.id)
      .select("id, poster_path");
    if (error) throw new Error(error.message);
    const row = gone?.[0];
    if (!row) throw new Error("Only the organiser or an admin can delete this competition");
    if (row.poster_path) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.storage.from(BUCKET).remove([row.poster_path]);
    }
    return { ok: true };
  });

/** Players the organiser (or a signed-up player) can invite: same city first, never blocked, suspended or already in. */
export const listCompetitionInvitables = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), search: z.string().max(80).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: me } = await supabase.from("profiles").select("id, locations").eq("user_id", userId).maybeSingle();
    if (!me) return { people: [] as InvitablePlayer[] };
    const search = data.search?.trim() ?? "";
    let q = supabase.from("profiles").select("id, first_name, photo_url, level_rating, locations")
      .is("suspended_at", null).neq("id", me.id).order("first_name", { ascending: true });
    if (search) q = q.ilike("first_name", `%${search.replace(/[\\%_,]/g, "\\$&")}%`);
    q = q.limit(search ? 100 : 300);
    const [{ data: people }, { data: entries }, { data: invited }, { data: blocks }] = await Promise.all([
      q,
      supabase.from("competition_entries").select("profile_id").eq("competition_id", data.id).limit(200),
      supabase.from("competition_invites").select("invitee_profile_id").eq("competition_id", data.id).limit(500),
      supabase.from("blocks").select("blocked_profile_id, blocker_profile_id").or(`blocker_profile_id.eq.${me.id},blocked_profile_id.eq.${me.id}`).limit(500),
    ]);
    const { sharesMyCity } = await import("@/lib/area-match");
    const blocked = new Set((blocks ?? []).flatMap((b) => [b.blocked_profile_id, b.blocker_profile_id]));
    const joined = new Set((entries ?? []).map((e) => e.profile_id));
    const inv = new Set((invited ?? []).map((i) => i.invitee_profile_id));
    const out: InvitablePlayer[] = (people ?? [])
      .filter((p) => !blocked.has(p.id) && (search || sharesMyCity(me as never, p as never)))
      .slice(0, 120)
      .map((p) => ({ id: p.id, first_name: p.first_name, photo_url: p.photo_url, level_rating: p.level_rating == null ? null : Number(p.level_rating), joined: joined.has(p.id), invited: inv.has(p.id) }));
    return { people: out };
  });

export type InvitablePlayer = { id: string; first_name: string | null; photo_url: string | null; level_rating: number | null; joined: boolean; invited: boolean };

export type CompetitionMessage = {
  id: string;
  sender_profile_id: string;
  body: string;
  created_at: string;
  edited_at: string | null;
  sender: { id: string; first_name: string; photo_url: string | null } | null;
};

/** Private pozo/americana chat; table policies admit only the organiser and signed-up players. */
export const listCompetitionMessages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    // The sender is a many-to-one profile relation, so one bounded query can
    // return the messages and their display names without a second lookup.
    const { data: rows, error } = await context.supabase
      .from("competition_messages")
      .select("id, sender_profile_id, body, created_at, edited_at, sender:profiles!competition_messages_sender_profile_id_fkey(id, first_name, photo_url)")
      .eq("competition_id", data.id)
      .order("created_at", { ascending: true })
      .limit(300);
    if (error) throw new Error(error.message);
    const messages: CompetitionMessage[] = (rows ?? []).map((m: any) => ({
      id: m.id,
      sender_profile_id: m.sender_profile_id,
      body: m.body,
      created_at: m.created_at,
      edited_at: m.edited_at,
      sender: Array.isArray(m.sender) ? (m.sender[0] ?? null) : m.sender,
    }));
    return { messages };
  });

export const sendCompetitionMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), body: z.string().trim().min(1).max(2000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: profile } = await context.supabase.from("profiles").select("id").eq("user_id", context.userId).maybeSingle();
    if (!profile) throw new Error("No profile");
    const { error } = await context.supabase.from("competition_messages").insert({
      competition_id: data.id,
      sender_profile_id: profile.id,
      body: data.body,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const editCompetitionMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ messageId: z.string().uuid(), body: z.string().trim().min(1).max(2000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: profile } = await context.supabase.from("profiles").select("id").eq("user_id", context.userId).maybeSingle();
    if (!profile) throw new Error("No profile");
    const { data: rows, error } = await context.supabase
      .from("competition_messages")
      .update({ body: data.body, edited_at: new Date().toISOString() })
      .eq("id", data.messageId)
      .eq("sender_profile_id", profile.id)
      .select("id");
    if (error) throw new Error(error.message);
    if (!rows?.length) throw new Error("You can only edit your own messages");
    return { ok: true };
  });

export const deleteCompetitionMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ messageId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("competition_messages")
      .delete()
      .eq("id", data.messageId)
      .select("id");
    if (error) throw new Error(error.message);
    if (!rows?.length) throw new Error("You can only delete your own messages");
    return { ok: true };
  });

/** Sends invitations; the database checks the caller is the organiser or signed up, and notifies each player once. */
export const inviteToCompetition = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), invitees: z.array(z.string().uuid()).min(1).max(40) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: n, error } = await context.supabase.rpc("invite_to_competition", { _competition: data.id, _invitees: data.invitees });
    if (error) throw new Error(error.message);
    return { sent: Number(n ?? 0) };
  });
