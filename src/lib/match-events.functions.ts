import { isAllowedShortLinkTarget } from "./qa-safety";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { PADEL_LEVELS } from "./types";
import { DEFAULT_GENDER_RULE, GENDER_RULES, genderRuleAllows, houseGameUnclaimed, matchCapacity, playtomicListingExpired, NEW_CLASS_STUDENTS, type GenderRule } from "./match-rules";
import { feedKeywords } from "./feed-areas";
import { canInviteToMatch, inviteNameMatches, playerFitsMatchCommunity } from "./match-invites";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_maps";

// ---------- Club search (Google Places API - New, via gateway) ----------
export const searchClubs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { query: string; near?: { lat: number; lng: number } | null }) =>
    z.object({
      query: z.string().min(2).max(120),
      near: z.object({ lat: z.number(), lng: z.number() }).nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const LOVABLE_API_KEY = process.env.LOVABLE_API_KEY;
    // Some project keys are restricted to browser referrers and reject server-side
    // calls with 403 API_KEY_HTTP_REFERRER_BLOCKED. Try every available key.
    const KEYS = Array.from(
      new Set(
        [process.env.GOOGLE_MAPS_API_KEY, process.env.GOOGLE_MAPS_API_KEY_1].filter(
          (k): k is string => !!k,
        ),
      ),
    );
    if (!LOVABLE_API_KEY || KEYS.length === 0) return { results: [] as ClubResult[] };

    const runQuery = async (textQuery: string): Promise<ClubResult[]> => {
      const body: Record<string, unknown> = { textQuery, maxResultCount: 8, languageCode: "es" };
      if (data.near) {
        body.locationBias = {
          circle: { center: { latitude: data.near.lat, longitude: data.near.lng }, radius: 50000 },
        };
      }
      try {
        let res: Response | null = null;
        for (const key of KEYS) {
          res = await fetch(`${GATEWAY_URL}/places/v1/places:searchText`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${LOVABLE_API_KEY}`,
              "X-Connection-Api-Key": key,
              Referer: "https://padelsetmatch.com/",
              "Content-Type": "application/json",
              "X-Goog-FieldMask":
                "places.id,places.displayName,places.formattedAddress,places.location,places.addressComponents",
            },
            body: JSON.stringify(body),
          });
          if (res.ok) break;
          console.error(`Places search failed [${res.status}]: ${await res.clone().text()}`);
        }
        if (!res || !res.ok) return [];
        const json = await res.json() as {
          places?: Array<{
            id: string;
            displayName?: { text?: string };
            formattedAddress?: string;
            location?: { latitude: number; longitude: number };
            addressComponents?: Array<{ types: string[]; longText: string; shortText?: string }>;
          }>;
        };
        return (json.places ?? []).map((p) => {
          const city = p.addressComponents?.find((c) => c.types?.includes("locality"))?.longText
            ?? p.addressComponents?.find((c) => c.types?.includes("administrative_area_level_2"))?.longText
            ?? "";
          const country = p.addressComponents?.find((c) => c.types?.includes("country"))?.longText ?? "";
          return {
            place_id: p.id,
            name: p.displayName?.text ?? "",
            address: p.formattedAddress ?? "",
            lat: p.location?.latitude ?? null,
            lng: p.location?.longitude ?? null,
            city,
            country,
          };
        });
      } catch {
        return [];
      }
    };

    // Google-Maps-style suggestions: autocomplete tolerates typos and partial words.
    const runAutocomplete = async (input: string): Promise<ClubResult[]> => {
      const body: Record<string, unknown> = { input, languageCode: "es" };
      if (data.near) {
        body.locationBias = {
          circle: { center: { latitude: data.near.lat, longitude: data.near.lng }, radius: 50000 },
        };
      }
      try {
        let res: Response | null = null;
        for (const key of KEYS) {
          res = await fetch(`${GATEWAY_URL}/places/v1/places:autocomplete`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${LOVABLE_API_KEY}`,
              "X-Connection-Api-Key": key,
              Referer: "https://padelsetmatch.com/",
              "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
          });
          if (res.ok) break;
          console.error(`Places autocomplete failed [${res.status}]: ${await res.clone().text()}`);
        }
        if (!res || !res.ok) return [];
        const json = (await res.json()) as {
          suggestions?: Array<{
            placePrediction?: {
              placeId?: string;
              text?: { text?: string };
              structuredFormat?: { mainText?: { text?: string }; secondaryText?: { text?: string } };
            };
          }>;
        };
        return (json.suggestions ?? [])
          .map((s) => s.placePrediction)
          .filter((p): p is NonNullable<typeof p> => !!p?.placeId)
          .map((p) => ({
            place_id: p.placeId!,
            name: p.structuredFormat?.mainText?.text ?? p.text?.text ?? "",
            address: p.structuredFormat?.secondaryText?.text ?? "",
            lat: null,
            lng: null,
            city: "",
            country: "",
          }));
      } catch {
        return [];
      }
    };

    // Search the exact text the user typed AND a padel-biased variant, then merge.
    const q = data.query.trim();
    const [exact, padel, suggestions, rawSuggestions] = await Promise.all([
      runQuery(q),
      runQuery(/p[áa]del/i.test(q) ? `${q} club` : `${q} padel`),
      runAutocomplete(/p[áa]del/i.test(q) ? q : `${q} padel`),
      runAutocomplete(q),
    ]);

    const seen = new Set<string>();
    const results: ClubResult[] = [];
    for (const r of [...suggestions, ...padel, ...exact, ...rawSuggestions]) {
      if (!r.place_id || seen.has(r.place_id)) continue;
      seen.add(r.place_id);
      results.push(r);
    }
    return { results: results.slice(0, 12) };
  });

// Resolve a place picked from autocomplete (no coords/city yet) into full details.
export const getClubDetails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { place_id: string }) =>
    z.object({ place_id: z.string().min(3).max(300) }).parse(d),
  )
  .handler(async ({ data }) => {
    const LOVABLE_API_KEY = process.env.LOVABLE_API_KEY;
    const KEYS = Array.from(
      new Set(
        [process.env.GOOGLE_MAPS_API_KEY, process.env.GOOGLE_MAPS_API_KEY_1].filter(
          (k): k is string => !!k,
        ),
      ),
    );
    if (!LOVABLE_API_KEY || KEYS.length === 0) return { result: null as ClubResult | null };
    try {
      let res: Response | null = null;
      for (const key of KEYS) {
        res = await fetch(
          `${GATEWAY_URL}/places/v1/places/${encodeURIComponent(data.place_id.replace(/^places\//, ""))}`,
          {
            headers: {
              Authorization: `Bearer ${LOVABLE_API_KEY}`,
              "X-Connection-Api-Key": key,
              Referer: "https://padelsetmatch.com/",
              "X-Goog-FieldMask":
                "id,displayName,formattedAddress,location,addressComponents",
            },
          },
        );
        if (res.ok) break;
        console.error(`Place details failed [${res.status}]: ${await res.clone().text()}`);
      }
      if (!res || !res.ok) return { result: null as ClubResult | null };
      const p = (await res.json()) as {
        id: string;
        displayName?: { text?: string };
        formattedAddress?: string;
        location?: { latitude: number; longitude: number };
        addressComponents?: Array<{ types: string[]; longText: string }>;
      };
      const city =
        p.addressComponents?.find((c) => c.types?.includes("locality"))?.longText ??
        p.addressComponents?.find((c) => c.types?.includes("administrative_area_level_2"))?.longText ??
        "";
      const country = p.addressComponents?.find((c) => c.types?.includes("country"))?.longText ?? "";
      return {
        result: {
          place_id: p.id,
          name: p.displayName?.text ?? "",
          address: p.formattedAddress ?? "",
          lat: p.location?.latitude ?? null,
          lng: p.location?.longitude ?? null,
          city,
          country,
        } as ClubResult,
      };
    } catch {
      return { result: null as ClubResult | null };
    }
  });



export type ClubResult = {
  place_id: string;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  city: string;
  country: string;
};

// ---------- Create ----------
const CreateInput = z.object({
  starts_at: z.string().min(1),
  club_name: z.string().min(1).max(200),
  club_address: z.string().max(400).nullable().optional(),
  club_place_id: z.string().max(200).nullable().optional(),
  club_lat: z.number().nullable().optional(),
  club_lng: z.number().nullable().optional(),
  city: z.string().max(120).nullable().optional(),
  country: z.string().max(120).nullable().optional(),
  level_min: z.enum(PADEL_LEVELS),
  level_max: z.enum(PADEL_LEVELS),
  level_lo: z.number().min(0).max(7).nullable().optional(),
  level_hi: z.number().min(0).max(7).nullable().optional(),
  gender_rule: z.enum(GENDER_RULES),
  extra_confirmed: z.number().int().min(0).max(3),
  note: z.string().max(500).nullable().optional(),
  playtomic_link: z.string().max(500).nullable().optional(),
  court_booked: z.boolean(),
  is_private_court: z.boolean().optional(),
  free_court: z.boolean().optional(),
  is_class: z.boolean().optional(),
  class_students: z.number().int().min(1).max(4).nullable().optional(),
  duration_minutes: z.union([z.literal(60), z.literal(90)]).optional(),
  class_fee: z.string().trim().max(40).nullable().optional(),
  joins_on_playtomic: z.boolean().optional(),
});

export const createMatchEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.infer<typeof CreateInput>) => CreateInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id, locations").eq("user_id", userId).maybeSingle();
    if (!profile) throw new Error("No profile");
    // Typed-in courts no longer ask for a city: use the host's first saved area so area feeds still find the match.
    let city = data.city?.trim() || null;
    if (!city) {
      const first = (profile.locations ?? []).find((l: unknown): l is string => typeof l === "string" && l.length > 0);
      const parts = first ? first.split("|").map((s) => s.trim()).filter(Boolean) : [];
      city = parts[parts.length - 1] || null;
    }
    // A match shared from Playtomic is joined there: it needs a valid link, is a
    // match (not a class) and its court is already booked on Playtomic.
    const shared = !!data.joins_on_playtomic;
    let playtomicLink = data.playtomic_link ?? null;
    if (shared) {
      const { normalizePlaytomicLink } = await import("./affinity");
      const n = normalizePlaytomicLink(playtomicLink);
      if (!n.url) throw new Error("Paste your Playtomic match link");
      playtomicLink = n.url;
    }
    const { data: created, error } = await supabase
      .from("match_events")
      .insert({
        ...data,
        ...exactLevelPatch(data),
        city,
        playtomic_link: playtomicLink,
        ...(shared ? { is_class: false, court_booked: true, free_court: false } : {}),
        ...(data.is_class && !shared
          ? { extra_confirmed: 0, class_students: data.class_students ?? NEW_CLASS_STUDENTS, class_fee: data.class_fee || null }
          : { class_students: null, class_fee: null }),
        host_profile_id: profile.id,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: created.id };
  });

// ---------- Quick create (one-tap from schedule grid) ----------
export const quickCreateMatchEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { starts_at: string }) =>
    z.object({ starts_at: z.string().min(1) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, level, locations")
      .eq("user_id", userId)
      .maybeSingle();
    if (!profile) throw new Error("Please add your name and padel level first.");
    if (!profile.level) throw new Error("Please add your padel level first.");
    const level = profile.level as (typeof PADEL_LEVELS)[number];
    // Derive a default city from the user's first saved location if any.
    let city: string | null = null;
    const rawLocs = (profile.locations ?? []).filter(
      (l): l is string => typeof l === "string" && l.length > 0,
    );
    if (rawLocs[0]) {
      const parts = rawLocs[0].split("|").map((s) => s.trim()).filter(Boolean);
      city = parts[parts.length - 1] || parts[0] || null;
    }
    const { data: created, error } = await supabase
      .from("match_events")
      .insert({
        starts_at: data.starts_at,
        club_name: "TBD",
        club_address: null,
        club_place_id: null,
        club_lat: null,
        club_lng: null,
        city,
        country: null,
        level_min: level,
        level_max: level,
        gender_rule: DEFAULT_GENDER_RULE,
        extra_confirmed: 0,
        note: null,
        playtomic_link: null,
        court_booked: false,
        host_profile_id: profile.id,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: created.id };
  });



// ---------- List open events ----------
export const listOpenEvents = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { city?: string | null; needs?: number | null; myLocations?: boolean; visit?: string | null }) =>
    z.object({ city: z.string().nullable().optional(), needs: z.number().int().nullable().optional(), myLocations: z.boolean().optional(), visit: z.string().min(3).max(200).nullable().optional() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id, locations").eq("user_id", userId).maybeSingle();
    // Only games in the player's own areas (La Moraleja players see La Moraleja, not all of Madrid).
    // Viewing one community (mine or one I'm visiting) narrows to that place.
    const myKeywords = feedKeywords(data.visit ? [data.visit] : profile?.locations);

    const sinceIso = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const baseSelect = "*, host:profiles!match_events_host_profile_id_fkey(first_name), participants:match_event_participants(profile_id, profiles(id, first_name, photo_url, gender, level, level_rating, is_coach))";

    // Always include events the user is involved in (host, participant, or invited),
    // regardless of city filter, otherwise a match joined via share link outside
    // their areas would disappear from their Play page.
    const involvedIds = new Set<string>();
    if (profile) {
      const [{ data: mine }, { data: parts }, { data: invs }] = await Promise.all([
        // Ready-made open games (auto_slot_id) only follow the area filter, so the
        // organiser does not see every city's daily games in their own feed.
        supabase.from("match_events").select("id").eq("host_profile_id", profile.id).is("auto_slot_id", null).gte("starts_at", sinceIso),
        supabase.from("match_event_participants").select("match_event_id, match_events!inner(id, starts_at)").eq("profile_id", profile.id).gte("match_events.starts_at", sinceIso),
        supabase.from("match_event_invites").select("match_event_id, match_events!inner(id, starts_at)").eq("invitee_profile_id", profile.id).gte("match_events.starts_at", sinceIso),
      ]);
      (mine ?? []).forEach((r: any) => involvedIds.add(r.id));
      (parts ?? []).forEach((r: any) => involvedIds.add(r.match_event_id));
      (invs ?? []).forEach((r: any) => involvedIds.add(r.match_event_id));
    }

    const eventsMap = new Map<string, any>();

    // Area / city query (main list)
    if (!(data.myLocations && myKeywords.length === 0)) {
      let q = supabase
        .from("match_events")
        .select(baseSelect)
        .in("status", ["open", "full"])
        .gte("starts_at", sinceIso)
        .order("starts_at", { ascending: true })
        .limit(500);
      if (data.myLocations && myKeywords.length > 0) {
        // Match against BOTH city and club_address so nearby suburbs surface
        // (e.g. user stored "Madrid" and event city is "Alcobendas", the
        // address usually contains "Madrid").
        const safe = (s: string) => s.replace(/[,()]/g, " ").trim();
        const ors = myKeywords.flatMap((c) => {
          const s = safe(c);
          if (!s) return [];
          return [`city.ilike.%${s}%`, `club_address.ilike.%${s}%`, `club_name.ilike.%${s}%`];
        }).join(",");

        if (ors) q = q.or(ors);
      } else if (data.city) {
        q = q.ilike("city", `%${data.city}%`);
      }
      const { data: events, error } = await q;
      if (error) throw new Error(error.message);
      (events ?? []).forEach((e: any) => eventsMap.set(e.id, e));
    }

    // Merge in events the user is involved in but that weren't captured above
    const missingIds = Array.from(involvedIds).filter((id) => !eventsMap.has(id));
    if (missingIds.length > 0) {
      const { data: extra } = await supabase
        .from("match_events")
        .select(baseSelect)
        .in("id", missingIds)
        .in("status", ["open", "full"])
        .gte("starts_at", sinceIso);
      (extra ?? []).forEach((e: any) => eventsMap.set(e.id, e));
    }

    const nowDate = new Date();
    const merged = Array.from(eventsMap.values()).filter((e: any) => !playtomicListingExpired(e, nowDate) && (e.time_tbd || new Date(e.starts_at).getTime() + (e.duration_minutes ?? 90) * 60000 > nowDate.getTime())).sort((a: any, b: any) => a.starts_at.localeCompare(b.starts_at));
    const eventIds = merged.map((event: any) => event.id);
    const guestsByEvent = new Map<string, any[]>();
    if (eventIds.length > 0) {
      const { data: guests, error: guestsError } = await supabase
        .from("guest_participants")
        .select("id, match_event_id, display_name, level, created_at")
        .in("match_event_id", eventIds)
        .order("created_at", { ascending: true });
      if (guestsError) throw new Error(guestsError.message);
      for (const guest of guests ?? []) {
        const current = guestsByEvent.get(guest.match_event_id) ?? [];
        current.push(guest);
        guestsByEvent.set(guest.match_event_id, current);
      }
    }
    const list = merged.map((e: any) => {
      const guests = guestsByEvent.get(e.id) ?? [];
      const filled = (e.participants?.length ?? 0) + guests.length + (e.extra_confirmed ?? 0);
      // A ready-made game nobody has joined yet is neutral: no host shown, and
      // the first player to join becomes its host (database trigger).
      const unclaimed = houseGameUnclaimed(e);
      const iAmHost = !unclaimed && !!profile && e.host_profile_id === profile.id;
      const joined = !!profile && (e.participants ?? []).some((p: any) => p.profile_id === profile.id);
      // Ready-made daily games (auto_slot_id) list the organiser as host for
      // management only; they count as "my match" just once she actually joins.
      const iAmParticipant = joined || (iAmHost && !e.auto_slot_id);
      const capacity = matchCapacity(e);
      return { ...e, host: unclaimed ? null : e.host, unclaimed, guests, filled, capacity, needs: Math.max(0, capacity - filled), iAmHost, iAmParticipant, iAmPlaying: joined };
    });
    return { events: data.needs ? list.filter((e) => e.needs === data.needs) : list };
  });


// ---------- Get one ----------
export const getMatchEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id, gender").eq("user_id", userId).maybeSingle();
    const { data: event, error } = await supabase
      .from("match_events")
      .select("*, host:profiles!match_events_host_profile_id_fkey(id, first_name, photo_url), participants:match_event_participants(profile_id, joined_at, profiles(id, first_name, photo_url, gender, level, level_rating, is_coach))")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!event) return { event: null };
    const { data: guestsRaw } = await supabase
      .from("guest_participants")
      .select("id, display_name, level, created_at")
      .eq("match_event_id", data.id)
      .order("created_at", { ascending: true });
    let guests: any[] = guestsRaw ?? [];
    const filled = (event.participants?.length ?? 0) + guests.length + (event.extra_confirmed ?? 0);
    const unclaimed = houseGameUnclaimed(event);
    const iAmHost = !unclaimed && !!profile && event.host_profile_id === profile.id;
    // iAmPlaying = actually in the lineup. A host who stepped out still manages
    // the match (iAmParticipant) but can take a free place again.
    const iAmPlaying = !!profile && (event.participants ?? []).some((p: any) => p.profile_id === profile.id);
    const iAmParticipant = iAmPlaying || iAmHost;

    // Only the current host can see guest phone numbers (works after host transfer too).
    if (iAmHost && guests.length > 0) {
      const { data: contacts } = await supabase.rpc("host_get_guest_contacts" as never, { _event_id: data.id } as never);
      const phoneById = new Map<string, string>();
      for (const c of ((contacts ?? []) as unknown as any[])) phoneById.set(c.guest_id, c.phone);
      guests = guests.map((g: any) => ({ ...g, phone: phoneById.get(g.id) ?? null }));
    }

    const { data: invitesRaw } = await supabase
      .from("match_event_invites")
      .select("id, inviter_profile_id, invitee_profile_id, token, status, created_at, responded_at, invitee:profiles!match_event_invites_invitee_profile_id_fkey(id, first_name, photo_url, level)")
      .eq("match_event_id", data.id);
    const invites = invitesRaw ?? [];
    const myInvite = profile ? invites.find((i: any) => i.invitee_profile_id === profile.id) ?? null : null;

    return {
      event: { ...event, host: unclaimed ? null : event.host, unclaimed, guests, filled, capacity: matchCapacity(event), needs: Math.max(0, matchCapacity(event) - filled), invites, invite_lock_until: null, lock_active: false },
      me: profile ? { id: profile.id, gender: profile.gender, iAmParticipant, iAmPlaying, iAmHost, myInvite } : null,
    };


  });

// ---------- Join ----------
export const joinMatchEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id, gender, first_name, level").eq("user_id", userId).maybeSingle();
    if (!profile) throw new Error("Please add your name and padel level first.");
    if (!profile.first_name || !profile.level) throw new Error("Please add your name and padel level first.");
    const { data: event } = await supabase
      .from("match_events")
      .select("gender_rule, status, extra_confirmed, invite_lock_until, host_profile_id, is_class, class_students, auto_slot_id, joins_on_playtomic")
      .eq("id", data.id)
      .maybeSingle();
    if (!event) throw new Error("Match not found");
    if (event.joins_on_playtomic && event.host_profile_id !== profile.id) throw new Error("Join this match on Playtomic");
    if (event.status !== "open") throw new Error("This match is no longer open");
    let wasUnclaimed = false;
    if (event.auto_slot_id) {
      const { count: hostIn } = await supabase
        .from("match_event_participants")
        .select("id", { count: "exact", head: true })
        .eq("match_event_id", data.id)
        .eq("profile_id", event.host_profile_id);
      wasUnclaimed = (hostIn ?? 0) === 0;
    }
    if (event.gender_rule === "men_only" && profile.gender && profile.gender !== "man") throw new Error("This match is for men only");
    if (event.gender_rule === "women_only" && profile.gender && profile.gender !== "woman") throw new Error("This match is for women only");
    // First-come, first-served: no invite lock. Auto-accept a pending invite if the invitee joins directly.
    if (profile && event.host_profile_id !== profile.id) {
      const { data: inv } = await supabase
        .from("match_event_invites")
        .select("id, status")
        .eq("match_event_id", data.id)
        .eq("invitee_profile_id", profile.id)
        .maybeSingle();
      if (inv && inv.status === "pending") {
        await supabase.from("match_event_invites").update({ status: "accepted", responded_at: new Date().toISOString() } as never).eq("id", inv.id);
      }
    }

    const { count } = await supabase
      .from("match_event_participants")
      .select("id", { count: "exact", head: true })
      .eq("match_event_id", data.id);
    if ((count ?? 0) + (event.extra_confirmed ?? 0) >= matchCapacity(event)) throw new Error(event.is_class ? "This class is full" : "This match is full");
    const { error } = await supabase
      .from("match_event_participants")
      .insert({ match_event_id: data.id, profile_id: profile.id });
    if (error && !error.message.includes("duplicate")) throw new Error(error.message);
    // Joining an empty ready-made game makes you its host; tell the player.
    let becameHost = false;
    if (!error && wasUnclaimed) {
      const { data: after } = await supabase.from("match_events").select("host_profile_id").eq("id", data.id).maybeSingle();
      becameHost = after?.host_profile_id === profile.id;
    }
    return { ok: true, becameHost };
  });

// ---------- Leave ----------
export const leaveMatchEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!profile) throw new Error("No profile");
    const { error: leaveError } = await supabase
      .from("match_event_participants")
      .delete()
      .eq("match_event_id", data.id)
      .eq("profile_id", profile.id);
    if (leaveError) throw new Error(leaveError.message);
    // If it was full, re-open
    await supabase.from("match_events").update({ status: "open" }).eq("id", data.id).eq("status", "full");
    return { ok: true };
  });

// ---------- Cancel (host) ----------
// Ready-made daily games are shared: whoever hosts them can leave (hosting
// passes on) but not cancel or delete them. Only app admins can remove one.
async function assertNotHouseGame(supabase: any, eventId: string) {
  const { data: ev } = await supabase.from("match_events").select("auto_slot_id").eq("id", eventId).maybeSingle();
  if (!ev?.auto_slot_id) return;
  const { data: isAdmin } = await supabase.rpc("is_current_user_admin");
  if (isAdmin !== true) throw new Error("Ready-made games can't be cancelled or deleted. Leave instead and the next player hosts.");
}

export const cancelMatchEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!profile) throw new Error("No profile");
    await assertNotHouseGame(supabase, data.id);
    const { error } = await supabase
      .from("match_events")
      .update({ status: "cancelled" })
      .eq("id", data.id)
      .eq("host_profile_id", profile.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------- Delete (host) ----------
export const deleteMatchEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!profile) throw new Error("No profile");
    await assertNotHouseGame(supabase, data.id);
    // Like Playtomic: once another player has joined, an active match can only be
    // cancelled (which notifies them), never silently deleted.
    const { data: ev } = await supabase
      .from("match_events")
      .select("status")
      .eq("id", data.id)
      .eq("host_profile_id", profile.id)
      .maybeSingle();
    if (!ev) throw new Error("Match not found");
    if (ev.status !== "cancelled") {
      const [{ count: others }, { count: guests }] = await Promise.all([
        supabase.from("match_event_participants").select("profile_id", { count: "exact", head: true }).eq("match_event_id", data.id).neq("profile_id", profile.id),
        supabase.from("guest_participants").select("id", { count: "exact", head: true }).eq("match_event_id", data.id),
      ]);
      if ((others ?? 0) + (guests ?? 0) > 0) {
        throw new Error("Players have joined. Cancel the match instead so they're notified.");
      }
    }
    const { error } = await supabase
      .from("match_events")
      .delete()
      .eq("id", data.id)
      .eq("host_profile_id", profile.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------- Transfer host to another joined player ----------
export const transferMatchHost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; new_host_profile_id: string }) =>
    z.object({ id: z.string().uuid(), new_host_profile_id: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { error } = await supabase.rpc("transfer_match_host", {
      _event: data.id,
      _new_host_profile_id: data.new_host_profile_id,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });



// ---------- Duplicate (host), copy match to another slot, keep participants ----------
export const duplicateMatchEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; starts_at: string }) =>
    z.object({ id: z.string().uuid(), starts_at: z.string().min(1) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!profile) throw new Error("No profile");
    const { data: src } = await supabase
      .from("match_events")
      .select("*")
      .eq("id", data.id)
      .eq("host_profile_id", profile.id)
      .maybeSingle();
    if (!src) throw new Error("Only the host can duplicate this match");
    const { data: created, error } = await supabase
      .from("match_events")
      .insert({
        starts_at: data.starts_at,
        club_name: src.club_name,
        club_address: src.club_address,
        club_place_id: src.club_place_id,
        club_lat: src.club_lat,
        club_lng: src.club_lng,
        city: src.city,
        country: src.country,
        level_min: src.level_min,
        level_max: src.level_max,
        level_lo: src.level_lo,
        level_hi: src.level_hi,
        gender_rule: src.gender_rule,
        free_court: src.free_court ?? false,
        is_class: src.is_class ?? false,
        class_students: src.class_students ?? null,
        class_fee: src.class_fee ?? null,
        duration_minutes: src.duration_minutes ?? 90,
        extra_confirmed: src.extra_confirmed ?? 0,
        note: src.note,
        playtomic_link: src.playtomic_link,
        court_booked: false,
        host_profile_id: profile.id,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    // Copy participants
    const { data: parts } = await supabase
      .from("match_event_participants")
      .select("profile_id")
      .eq("match_event_id", data.id);
    const rows = (parts ?? []).map((p: any) => ({ match_event_id: created.id, profile_id: p.profile_id }));
    if (rows.length > 0) {
      await supabase.from("match_event_participants").insert(rows);
    }
    return { id: created.id };
  });

// ---------- Update (host) ----------
const UpdateInput = z.object({
  id: z.string().uuid(),
  starts_at: z.string().min(1).optional(),
  time_tbd: z.boolean().optional(),
  club_name: z.string().min(1).max(200).optional(),
  club_address: z.string().max(400).nullable().optional(),
  club_place_id: z.string().max(200).nullable().optional(),
  club_lat: z.number().nullable().optional(),
  club_lng: z.number().nullable().optional(),
  city: z.string().max(120).nullable().optional(),
  country: z.string().max(120).nullable().optional(),
  level_min: z.enum(PADEL_LEVELS).optional(),
  level_max: z.enum(PADEL_LEVELS).optional(),
  level_lo: z.number().min(0).max(7).nullable().optional(),
  level_hi: z.number().min(0).max(7).nullable().optional(),
  gender_rule: z.enum(GENDER_RULES).optional(),
  extra_confirmed: z.number().int().min(0).max(3).optional(),
  note: z.string().max(500).nullable().optional(),
  playtomic_link: z.string().max(500).nullable().optional(),
  court_booked: z.boolean().optional(),
  is_private_court: z.boolean().optional(),
  free_court: z.boolean().optional(),
  is_class: z.boolean().optional(),
  class_students: z.number().int().min(1).max(4).nullable().optional(),
  duration_minutes: z.union([z.literal(60), z.literal(90)]).optional(),
  class_fee: z.string().trim().max(40).nullable().optional(),
  status: z.enum(["open", "full", "cancelled", "played"]).optional(),
  joins_on_playtomic: z.boolean().optional(),
});
import { nonHostCanEdit, pickPlayerEditable } from "./match-player-edit";
import { matchLevelFields } from "./level-label";

/**
 * Exact numbers decide the bands, never the other way round, so a client cannot
 * save a range whose band disagrees with it. One number without the other, or
 * an explicit clear, removes the exact range and keeps the bands sent.
 */
function exactLevelPatch(d: { level_lo?: number | null | undefined; level_hi?: number | null | undefined }) {
  if (d.level_lo === undefined && d.level_hi === undefined) return {};
  if (d.level_lo == null || d.level_hi == null) return { level_lo: null, level_hi: null };
  const f = matchLevelFields(d.level_lo, d.level_hi);
  return { ...f, level_min: f.level_min as (typeof PADEL_LEVELS)[number], level_max: f.level_max as (typeof PADEL_LEVELS)[number] };
}
export const updateMatchEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.infer<typeof UpdateInput>) => UpdateInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!profile) throw new Error("No profile");
    const { id, ...sentPatch } = data;
    const rawPatch = { ...sentPatch, ...exactLevelPatch(sentPatch) };
    const { data: current } = await supabase
      .from("match_events")
      .select("extra_confirmed, host_profile_id, status, is_class, class_students, joins_on_playtomic")
      .eq("id", id)
      .maybeSingle();
    if (!current) throw new Error("Match not found");
    const isHost = current.host_profile_id === profile.id;
    if (!isHost) {
      // Playtomic is the source of truth for a shared match; only its organiser updates the listing.
      if (current.joins_on_playtomic) throw new Error("Only the organiser can edit a Playtomic match");
      // Any player already in the match may edit where/when/level/note only.
      // Cancel, delete, gender, booking and class settings stay with the host.
      if (!nonHostCanEdit(current.status)) throw new Error("Match was cancelled");
      const { data: inGame } = await supabase
        .from("match_event_participants")
        .select("id")
        .eq("match_event_id", id)
        .eq("profile_id", profile.id)
        .maybeSingle();
      if (!inGame) throw new Error("Only players in this match can edit it");
      const allowed = pickPlayerEditable(rawPatch);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin.from("match_events").update(allowed as never).eq("id", id);
      if (error) throw new Error(error.message);
      return { ok: true };
    }
    const inputPatch = rawPatch;
    const { count } = await supabase
      .from("match_event_participants")
      .select("id", { count: "exact", head: true })
      .eq("match_event_id", id);
    const isClass = inputPatch.is_class ?? current.is_class ?? false;
    const capacity = matchCapacity({
      is_class: isClass,
      class_students: inputPatch.class_students !== undefined ? inputPatch.class_students : current.class_students,
    });
    const { count: guestCount } = await supabase
      .from("guest_participants")
      .select("id", { count: "exact", head: true })
      .eq("match_event_id", id);
    const people = (count ?? 0) + (guestCount ?? 0);
    if (people > capacity) {
      throw new Error(`${people} players have already joined. Choose room for at least ${people - 1} student${people - 1 === 1 ? "" : "s"}.`);
    }
    const extraConfirmed = Math.min(
      isClass ? 0 : inputPatch.extra_confirmed ?? current.extra_confirmed ?? 0,
      Math.max(0, capacity - people),
    );
    const filled = people + extraConfirmed;
    const patch = {
      ...inputPatch,
      ...(isClass ? {} : { class_students: null, class_fee: null }),
      extra_confirmed: extraConfirmed,
      status: inputPatch.status ?? (filled >= capacity ? "full" : "open"),
    };
    const { error } = await supabase
      .from("match_events")
      .update(patch)
      .eq("id", id)
      .eq("host_profile_id", profile.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------- Chat: list + send + edit/delete ----------
export const listEventMessages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    // Messages, membership and read times are independent. Load them together
    // so the conversation does not wait for the message history first.
    const [messagesResult, meResult, eventResult, readsResult] = await Promise.all([
      supabase
        .from("match_event_messages")
        .select("id, sender_profile_id, guest_id, body, created_at, edited_at, sender:profiles!match_event_messages_sender_profile_id_fkey(first_name, photo_url), guest:guest_participants(display_name)")
        .eq("match_event_id", data.id)
        .order("created_at", { ascending: true })
        .limit(200),
      supabase.from("profiles").select("id").eq("user_id", context.userId).maybeSingle(),
      supabase.from("match_events")
        .select("host_profile_id, auto_slot_id, host:profiles!match_events_host_profile_id_fkey(first_name), participants:match_event_participants(profile_id, profiles(first_name))")
        .eq("id", data.id).maybeSingle(),
      supabase.from("match_event_reads").select("profile_id, last_read_at").eq("match_event_id", data.id),
    ]);
    const { data: msgs, error } = messagesResult;
    if (error) throw new Error(error.message);
    const me = meResult.data;
    const ev = eventResult.data;
    const reads = readsResult.data;
    const myId = me?.id ?? null;
    const readAt = new Map((reads ?? []).map((r) => [r.profile_id, r.last_read_at]));
    const members = new Map<string, string | null>();
    const e = ev as { host_profile_id: string | null; auto_slot_id: string | null; host: { first_name: string | null } | null; participants: Array<{ profile_id: string; profiles: { first_name: string | null } | null }> | null } | null;
    for (const p of e?.participants ?? []) members.set(p.profile_id, p.profiles?.first_name ?? null);
    // A ready-made game's organiser is not in the chat until they play.
    if (e?.host_profile_id && !houseGameUnclaimed(e) && !members.has(e.host_profile_id)) members.set(e.host_profile_id, e.host?.first_name ?? null);
    const readers = [...members.entries()]
      .filter(([id]) => id !== myId)
      .map(([profile_id, first_name]) => ({ profile_id, first_name, last_read_at: readAt.get(profile_id) ?? null }));
    return { messages: msgs ?? [], readers, my_profile_id: myId };
  });

export const markEventChatRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!profile) return { ok: false };
    // Row-level rules accept this only from players in the match.
    const { error } = await supabase
      .from("match_event_reads")
      .upsert({ match_event_id: data.id, profile_id: profile.id, last_read_at: new Date().toISOString() }, { onConflict: "match_event_id,profile_id" });
    return { ok: !error };
  });

export const sendEventMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; body: string }) =>
    z.object({ id: z.string().uuid(), body: z.string().min(1).max(2000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!profile) throw new Error("No profile");
    const { error } = await supabase
      .from("match_event_messages")
      .insert({ match_event_id: data.id, sender_profile_id: profile.id, body: data.body });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const editEventMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { messageId: string; body: string }) =>
    z.object({ messageId: z.string().uuid(), body: z.string().min(1).max(2000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!profile) throw new Error("No profile");
    const { error } = await supabase
      .from("match_event_messages")
      .update({ body: data.body, edited_at: new Date().toISOString() } as never)
      .eq("id", data.messageId)
      .eq("sender_profile_id", profile.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteEventMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { messageId: string }) => z.object({ messageId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!profile) throw new Error("No profile");
    // RLS allows: own message, match host, or app admin.
    const { data: deleted, error } = await supabase
      .from("match_event_messages")
      .delete()
      .eq("id", data.messageId)
      .select("id");
    if (error) throw new Error(error.message);
    if (!deleted || deleted.length === 0) throw new Error("You can only delete your own messages.");
    return { ok: true };
  });


// ---------- Public read: shareable match view (no auth) ----------
export const getPublicMatch = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { createClient } = await import("@supabase/supabase-js");
    const supabasePublic = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
    );
    const { data: view, error } = await supabasePublic.rpc("public_match_view" as never, { _event_id: data.id } as never);
    if (error) throw new Error(error.message);
    if (!view) return { match: null };
    const v = view as Record<string, unknown>;
    return {
      match: {
        ...v,
        extra_confirmed: (v.extra_confirmed as number) ?? 0,
        participant_names: (v.participant_names as string[]) ?? [],
      } as PublicMatchView,
    };
  });

export type PublicMatchView = {
  id: string;
  starts_at: string;
  club_name: string;
  club_address: string | null;
  city: string | null;
  country: string | null;
  gender_rule: GenderRule;
  level_min: string;
  level_max: string;
  note: string | null;
  court_booked: boolean;
  free_court?: boolean;
  joins_on_playtomic?: boolean;
  playtomic_link?: string | null;
  is_class?: boolean;
  class_students?: number | null;
  class_fee?: string | null;
  capacity?: number;
  status: string;
  extra_confirmed: number;
  filled: number;
  host: { first_name: string } | null;
  participant_names: string[];
};

// ---------- Save "lite" profile: first_name + level (+ optional city) ----------
export const saveLiteProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: {
    first_name: string;
    level: (typeof PADEL_LEVELS)[number];
    level_rating?: number | null;
    city?: string | null;
    gender?: "woman" | "man" | "non-binary" | "self-describe" | null;
    photo_url?: string | null;
  }) =>
    z.object({
      first_name: z.string().trim().min(1).max(40),
      level: z.enum(PADEL_LEVELS),
      level_rating: z.number().min(0).max(7).nullable().optional(),
      city: z.string().trim().max(120).nullable().optional(),
      gender: z.enum(["woman", "man", "non-binary", "self-describe"]).nullable().optional(),
      photo_url: z.string().trim().max(2000).nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: existing } = await supabase
      .from("profiles")
      .select("id, onboarding_stage")
      .eq("user_id", userId)
      .maybeSingle();
    const nextStage = existing?.onboarding_stage === "complete" ? "complete" : "lite";
    if (existing) {
      const patch: Record<string, unknown> = {
        first_name: data.first_name,
        level: data.level,
        onboarding_stage: nextStage,
      };
      if (data.level_rating != null) patch.level_rating = Math.round(data.level_rating * 10) / 10;
      if (data.city) patch.locations = [data.city];
      if (data.gender) patch.gender = data.gender;
      if (data.photo_url) patch.photo_url = data.photo_url;
      const { error } = await supabase.from("profiles").update(patch as never).eq("user_id", userId);
      if (error) throw new Error(error.message);
    } else {
      const row: Record<string, unknown> = {
        user_id: userId,
        first_name: data.first_name,
        level: data.level,
        onboarding_stage: "lite",
        is_seed: false,
      };
      if (data.level_rating != null) row.level_rating = Math.round(data.level_rating * 10) / 10;
      if (data.city) row.locations = [data.city];
      if (data.gender) row.gender = data.gender;
      if (data.photo_url) row.photo_url = data.photo_url;
      const { error } = await supabase.from("profiles").insert(row as never);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });


// ---------- Invites ----------
// First-come, first-served: invites are notifications, not reservations.



async function assertCanInvite(supabase: any, userId: string, eventId: string): Promise<string> {
  const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
  if (!profile) throw new Error("No profile");
  const { data: ev } = await supabase
    .from("match_events")
    .select("host_profile_id, status, joins_on_playtomic")
    .eq("id", eventId)
    .maybeSingle();
  if (!ev) throw new Error("Match not found");
  if (ev.host_profile_id !== profile.id) {
    const { data: participation } = await supabase
      .from("match_event_participants")
      .select("id")
      .eq("match_event_id", eventId)
      .eq("profile_id", profile.id)
      .maybeSingle();
    if (!canInviteToMatch(ev, profile.id, !!participation)) throw new Error("Only the host or a joined player can invite others");
  } else if (!canInviteToMatch(ev, profile.id, false)) {
    throw new Error("This match is not open for invitations");
  }
  return profile.id;
}

// Invite existing players by profile id
export const inviteToMatchEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string; profileIds: string[] }) =>
    z.object({ eventId: z.string().uuid(), profileIds: z.array(z.string().uuid()).min(1).max(50) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const inviterId = await assertCanInvite(supabase, userId, data.eventId);
    const rows = data.profileIds
      .filter((pid) => pid !== inviterId)
      .map((pid) => ({
        match_event_id: data.eventId,
        inviter_profile_id: inviterId,
        invitee_profile_id: pid,
        status: "pending" as const,
      }));
    if (rows.length === 0) return { invited: 0 };
    const { error } = await supabase
      .from("match_event_invites")
      .upsert(rows as never, { onConflict: "match_event_id,invitee_profile_id", ignoreDuplicates: true });
    if (error) throw new Error(error.message);
    return { invited: rows.length };

  });

// Create a shareable invite link (token)
export const createMatchInviteLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string }) => z.object({ eventId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const inviterId = await assertCanInvite(supabase, userId, data.eventId);
    const token = crypto.randomUUID().replace(/-/g, "") + Math.random().toString(36).slice(2, 8);
    const { data: row, error } = await supabase
      .from("match_event_invites")
      .insert({
        match_event_id: data.eventId,
        inviter_profile_id: inviterId,
        invitee_profile_id: null,
        token,
        status: "pending",
      } as never)
      .select("id, token")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id, token: row.token as string };

  });

// Respond to invite (accept / decline)
export const respondToMatchInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { inviteId: string; accept: boolean }) =>
    z.object({ inviteId: z.string().uuid(), accept: z.boolean() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id, gender, first_name, level").eq("user_id", userId).maybeSingle();
    if (!profile) throw new Error("No profile");
    const { data: invite } = await supabase
      .from("match_event_invites")
      .select("id, match_event_id, invitee_profile_id, status")
      .eq("id", data.inviteId)
      .maybeSingle();
    if (!invite) throw new Error("Invite not found");
    if (invite.invitee_profile_id !== profile.id) throw new Error("This invite isn't yours");
    // A withdrawn invite (status revoked, or anything that is no longer pending)
    // must never turn into a seat at the table.
    if (invite.status !== "pending") throw new Error("This invite is no longer valid");

    if (data.accept) {
      if (!profile.first_name || !profile.level) {
        throw new Error("Please add your name and padel level first.");
      }
      const { data: ev } = await supabase
        .from("match_events")
        .select("gender_rule, status, extra_confirmed, is_class, class_students")
        .eq("id", invite.match_event_id)
        .maybeSingle();
      if (!ev) throw new Error("Match not found");
      if (ev.status === "cancelled") throw new Error("This match was cancelled");
      if (ev.status === "played") throw new Error("This match already happened");
      if (ev.gender_rule === "men_only" && profile.gender && profile.gender !== "man") {
        throw new Error("This match is for men only");
      }
      if (ev.gender_rule === "women_only" && profile.gender && profile.gender !== "woman") {
        throw new Error("This match is for women only");
      }
      const { count } = await supabase
        .from("match_event_participants")
        .select("id", { count: "exact", head: true })
        .eq("match_event_id", invite.match_event_id);
      // Allow accept even if event is 'full' as long as an actual slot exists
      // (accounting for extra_confirmed placeholders). This keeps invited
      // players prioritized when the host set extra_confirmed.
      const cap = matchCapacity(ev);
      if ((count ?? 0) + (ev.extra_confirmed ?? 0) >= cap) {
        // Try to reclaim a placeholder slot for the invited player.
        const canReclaim = (ev.extra_confirmed ?? 0) > 0 && (count ?? 0) < cap;
        if (canReclaim) {
          await supabase
            .from("match_events")
            .update({ extra_confirmed: (ev.extra_confirmed ?? 0) - 1 } as never)
            .eq("id", invite.match_event_id);
        } else {
          throw new Error("This match is already full");
        }
      }
      const { error: insErr } = await supabase
        .from("match_event_participants")
        .insert({ match_event_id: invite.match_event_id, profile_id: profile.id } as never);
      if (insErr && !insErr.message.includes("duplicate")) {
        throw new Error(insErr.message);
      }
    }

    const newStatus = data.accept ? "accepted" : "declined";
    const { error: updErr } = await supabase
      .from("match_event_invites")
      .update({ status: newStatus, responded_at: new Date().toISOString() } as never)
      .eq("id", invite.id);
    if (updErr) throw new Error(updErr.message);
    return { ok: true, eventId: invite.match_event_id };
  });

// Accept a token-based invite (from WhatsApp link)
export const claimMatchInviteByToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { token: string }) => z.object({ token: z.string().min(8).max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!profile) throw new Error("Please finish your profile first");
    const { data: invite } = await supabase
      .from("match_event_invites")
      .select("id, match_event_id, invitee_profile_id, status")
      .eq("token", data.token)
      .maybeSingle();
    if (!invite) throw new Error("Invite link is invalid or expired");
    // If unclaimed, claim it for this user
    if (!invite.invitee_profile_id) {
      const { data: existing } = await supabase
        .from("match_event_invites")
        .select("id")
        .eq("match_event_id", invite.match_event_id)
        .eq("invitee_profile_id", profile.id)
        .maybeSingle();
      if (existing) {
        // Already have a direct invite, remove token row
        await supabase.from("match_event_invites").delete().eq("id", invite.id);
        return { ok: true, eventId: invite.match_event_id, inviteId: existing.id };
      }
      await supabase
        .from("match_event_invites")
        .update({ invitee_profile_id: profile.id } as never)
        .eq("id", invite.id);
    }
    return { ok: true, eventId: invite.match_event_id, inviteId: invite.id };
  });

// Revoke an invite: the host or the player who sent it.
export const revokeMatchInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { inviteId: string }) => z.object({ inviteId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!profile) throw new Error("No profile");
    const { data: invite } = await supabase
      .from("match_event_invites")
      .select("id, inviter_profile_id, event:match_events!match_event_invites_match_event_id_fkey(host_profile_id)")
      .eq("id", data.inviteId)
      .maybeSingle();
    const hostId = (invite as any)?.event?.host_profile_id;
    if (!invite || (invite.inviter_profile_id !== profile.id && hostId !== profile.id)) {
      throw new Error("Only the host or the player who sent this invite can cancel it");
    }
    const { error } = await supabase.from("match_event_invites").delete().eq("id", data.inviteId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Suggest eligible community members first, then existing teammates and friends.
export const listInvitableConnections = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string; search?: string }) =>
    z.object({ eventId: z.string().uuid(), search: z.string().max(80).optional() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!profile) return { people: [] as any[] };
    const { data: event } = await supabase
      .from("match_events")
      .select("host_profile_id, status, joins_on_playtomic, city, club_name, club_address, gender_rule")
      .eq("id", data.eventId)
      .maybeSingle();
    if (!event) return { people: [] as any[] };
    const { data: ownParticipation } = await supabase
      .from("match_event_participants")
      .select("id")
      .eq("match_event_id", data.eventId)
      .eq("profile_id", profile.id)
      .maybeSingle();
    if (!canInviteToMatch(event, profile.id, !!ownParticipation)) return { people: [] as any[] };

    const search = data.search?.trim() ?? "";
    let communityQuery = supabase
      .from("profiles")
      .select("id, first_name, photo_url, level, level_rating, gender, locations")
      .is("suspended_at", null)
      .neq("id", profile.id)
      .order("first_name", { ascending: true });
    if (search) communityQuery = communityQuery.ilike("first_name", `%${search.replace(/[\\%_,]/g, "\\$&")}%`);
    communityQuery = communityQuery.limit(search ? 100 : 250);

    const [{ data: matches }, { data: friends }, { data: community }, { data: alreadyInvited }, { data: participants }, { data: myBlocks }] = await Promise.all([
      supabase
        .from("matches")
        .select("profile_a, profile_b, a:profiles!matches_profile_a_fkey(id, first_name, photo_url, level, level_rating, gender), b:profiles!matches_profile_b_fkey(id, first_name, photo_url, level, level_rating, gender)")
        .or(`profile_a.eq.${profile.id},profile_b.eq.${profile.id}`)
        .limit(100),
      supabase
        .from("friendships")
        .select("requester_profile_id, addressee_profile_id, status, requester:profiles!friendships_requester_profile_id_fkey(id, first_name, photo_url, level, level_rating, gender), addressee:profiles!friendships_addressee_profile_id_fkey(id, first_name, photo_url, level, level_rating, gender)")
        .eq("status", "accepted")
        .or(`requester_profile_id.eq.${profile.id},addressee_profile_id.eq.${profile.id}`)
        .limit(100),
      communityQuery,
      supabase.from("match_event_invites").select("invitee_profile_id").eq("match_event_id", data.eventId).limit(200),
      supabase.from("match_event_participants").select("profile_id").eq("match_event_id", data.eventId).limit(20),
      supabase.from("blocks").select("blocked_profile_id").eq("blocker_profile_id", profile.id).limit(500),
    ]);

    const blockedIds = new Set((myBlocks ?? []).map((r: any) => r.blocked_profile_id));
    const seen = new Set<string>();
    const people: Array<{ id: string; first_name: string | null; photo_url: string | null; level: string | null; level_rating: number | null; gender: string | null; connection: boolean }> = [];
    const push = (p: any, connection: boolean) => {
      if (!p?.id || p.id === profile.id || seen.has(p.id) || blockedIds.has(p.id)) return;
      if (!genderRuleAllows(event.gender_rule, p.gender) || !inviteNameMatches(p.first_name, search)) return;
      seen.add(p.id);
      people.push({
        id: p.id,
        first_name: p.first_name ?? null,
        photo_url: p.photo_url ?? null,
        level: p.level ?? null,
        level_rating: p.level_rating == null ? null : Number(p.level_rating),
        gender: p.gender ?? null,
        connection,
      });
    };

    (community ?? []).filter((p: any) => playerFitsMatchCommunity(event, p)).forEach((p: any) => push(p, false));
    (matches ?? []).forEach((m: any) => push(m.profile_a === profile.id ? m.b : m.a, true));
    (friends ?? []).forEach((f: any) => push(f.requester_profile_id === profile.id ? f.addressee : f.requester, true));
    people.sort((a, b) => Number(a.connection) - Number(b.connection) || (a.first_name ?? "").localeCompare(b.first_name ?? ""));

    const invitedIds = new Set((alreadyInvited ?? []).map((r: any) => r.invitee_profile_id).filter(Boolean));
    const participantIds = new Set((participants ?? []).map((r: any) => r.profile_id));
    return {
      people: people.map(({ connection: _connection, ...p }) => ({
        ...p,
        invited: invitedIds.has(p.id),
        joined: participantIds.has(p.id),
      })),
    };
  });

// List my pending invites (for a notification badge / list)
export const listMyPendingInvites = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!profile) return { invites: [] as any[] };
    const { data } = await supabase
      .from("match_event_invites")
      .select("id, status, created_at, event:match_events!match_event_invites_match_event_id_fkey(id, starts_at, club_name, city, status, host:profiles!match_events_host_profile_id_fkey(first_name))")
      .eq("invitee_profile_id", profile.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });
    return { invites: data ?? [] };
  });

const SHORT_ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function makeShortCode(length = 8): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => SHORT_ALPHABET[b % SHORT_ALPHABET.length])
    .join("");
}

// Create a short redirect link for our own URLs (used for match invites / shares)
export const createShortLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { targetUrl: string }) =>
    z
      .object({
        targetUrl: z
          .string()
          .url()
          .max(2000)
          .refine(isAllowedShortLinkTarget, "Short links may only point at PadelSetMatch URLs"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    let code = makeShortCode();
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data: row, error } = await supabase
        .from("short_links")
        .insert({ code, target_url: data.targetUrl, created_by: userId })
        .select("code")
        .single();
      if (row) return { code: row.code, shortUrl: `/s/${row.code}` };
      if (error?.code === "23505") {
        code = makeShortCode();
        continue;
      }
      if (error) throw new Error(error.message);
    }
    throw new Error("Could not create short link");
  });

