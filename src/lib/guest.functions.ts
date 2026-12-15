import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Public (anon) Supabase client for guest RPCs, no session persistence.
function guestClient() {
  return createClient<Database>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => {
        const key = process.env.SUPABASE_PUBLISHABLE_KEY ?? "";
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      } },
    },
  );
}

const uuid = z.string().uuid();

export const guestJoinMatch = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        eventId: uuid,
        displayName: z.string().trim().min(1).max(40),
        level: z
          .enum(["just starting", "beginner", "casual", "intermediate", "advanced", "competitive"])
          .transform((l) => (l === "beginner" ? "just starting" : l)),
        phone: z.string().trim().min(4).max(32),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const sb = guestClient();
    const { data: res, error } = await sb.rpc("guest_join_match" as never, {
      _event_id: data.eventId,
      _display_name: data.displayName,
      _level: data.level,
      _phone: data.phone,
    } as never);
    if (error) throw new Error(error.message);
    return res as { guest_id: string; token: string };
  });

export const guestLeaveMatch = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ eventId: uuid, token: uuid }).parse(d))
  .handler(async ({ data }) => {
    const sb = guestClient();
    const { error } = await sb.rpc("guest_leave_match" as never, {
      _event_id: data.eventId,
      _token: data.token,
    } as never);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const guestLeaveByPhone = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ eventId: uuid, phone: z.string().trim().min(4).max(32) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: res, error } = await context.supabase.rpc("guest_leave_by_phone" as never, {
      _event_id: data.eventId,
      _phone: data.phone,
    } as never);
    if (error) throw new Error(error.message);
    return { ok: Boolean(res) };
  });

export const guestSendMessage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ eventId: uuid, token: uuid, body: z.string().trim().min(1).max(2000) }).parse(d),
  )
  .handler(async ({ data }) => {
    const sb = guestClient();
    const { data: res, error } = await sb.rpc("guest_send_message" as never, {
      _event_id: data.eventId,
      _token: data.token,
      _body: data.body,
    } as never);
    if (error) throw new Error(error.message);
    return { id: res as string };
  });

export const guestGetRoom = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ eventId: uuid, token: uuid }).parse(d))
  .handler(async ({ data }) => {
    const sb = guestClient();
    const { data: res, error } = await sb.rpc("guest_get_room" as never, {
      _event_id: data.eventId,
      _token: data.token,
    } as never);
    if (error) throw new Error(error.message);
    return res as {
      ok: boolean;
      match?: {
        id: string;
        starts_at: string;
        club_name: string | null;
        club_address: string | null;
        city: string | null;
        gender_rule: string;
        level_min: string;
        level_max: string;
        level_lo?: number | null;
        level_hi?: number | null;
        note: string | null;
        status: string;
        filled: number;
        host: { first_name: string | null } | null;
        participant_names: string[];
      };
      messages?: Array<{ id: string; body: string; created_at: string; sender_name: string; is_guest: boolean; is_me: boolean }>;
      guest?: { id: string; display_name: string };
    };
  });

export const listPublicUpcomingMatches = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ limit: z.number().int().min(1).max(100).optional() }).optional().parse(d) ?? {})
  .handler(async ({ data }) => {
    const sb = guestClient();
    const { data: res, error } = await sb.rpc("list_public_upcoming_matches" as never, {
      _limit: data?.limit ?? 40,
    } as never);
    if (error) throw new Error(error.message);
    // Drop games that have already finished (start + length in the past).
    const nowMs = Date.now();
    const live = ((res ?? []) as Array<{ starts_at: string; time_tbd?: boolean | null; duration_minutes?: number | null }>).filter(
      (e) => e.time_tbd || new Date(e.starts_at).getTime() + (e.duration_minutes ?? 90) * 60000 > nowMs,
    );
    return (live as unknown as Array<{
      id: string;
      starts_at: string;
      time_tbd?: boolean | null;
      club_name: string | null;
      city: string | null;
      club_address: string | null;
      level_min: string;
      level_max: string;
      level_lo?: number | null;
      level_hi?: number | null;
      gender_rule: string;
      status: string;
      court_booked: boolean | null;
      free_court?: boolean | null;
      note: string | null;
      /** Places in the game: 4, or coach + students for a class (public.match_event_capacity). */
      capacity?: number | null;
      filled: number;
      participant_names: string[];
      host_name: string | null;
    }>) ?? [];
  });

