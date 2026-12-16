import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { tidyHeadline } from "@/lib/clean-headline";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { bestCultureAffinity, formatNationalities, languageOverlap, locationAffinity, nationalityList, zoneAffinity } from "./affinity";
import { GENDERS, LOOKING_FOR, PADEL_LEVELS, type Profile } from "./types";
import { completeAccountDeletion, isOrderedAgeRange } from "./qa-safety";

const LEVEL_IDX: Record<string, number> = Object.fromEntries(PADEL_LEVELS.map((l, i) => [l, i]));

export const ProfileInput = z.object({
  first_name: z.string().min(1).max(40),
  age: z.number().int().min(18).max(99).nullable(),
  gender: z.enum(GENDERS),
  interested_in: z.array(z.enum(GENDERS)).default([]),
  friend_interested_in: z.array(z.string()).default([]),
  partner_interested_in: z.array(z.string()).default([]),
  age_min: z.number().int().min(18).max(99),
  age_max: z.number().int().min(18).max(99),
  age_bracket_lo: z.number().int().min(18).max(99).nullable().optional(),
  age_bracket_hi: z.number().int().min(18).max(99).nullable().optional(),
  nationality: z.string().max(40).default(""),
  nationality_2: z.string().max(40).default(""),
  zone: z.string().min(1).max(60),
  locations: z.array(z.string().min(1).max(240)).max(15).default([]),
  languages: z.array(z.string().min(1).max(30)).max(10).default([]),
  level: z.enum(PADEL_LEVELS),
  level_rating: z.number().min(0).max(7).nullable().optional(),
  priorities: z.array(z.string().min(1).max(40)).max(8).default([]),
  looking_for: z.enum(LOOKING_FOR),
  intents: z.array(z.enum(["padel", "friend", "relationship"])).default([]),
  bio: z.string().max(280).nullable().optional(),
  photo_url: z.string().min(1).max(2000).nullable().optional(),
  availability: z.array(z.string().min(1).max(40)).max(10).default([]),
  court_side: z.enum(["right", "left", "both"]).nullable().optional(),
  // mixed_doubles left the profile form: the column is no longer written, so a
  // saved value survives later edits and only legacy pairs still carry one.
  free_court_access: z.boolean().default(false),
  free_court_note: z.string().max(200).nullable().optional(),
  gender_custom: z.string().max(40).nullable().optional(),
  sexual_orientation: z.string().max(60).nullable().optional(),
  personal_traits: z.array(z.string().min(1).max(40)).max(10).default([]),
  padel_style: z.array(z.string().min(1).max(40)).max(3).default([]),
  world_mode: z.boolean().default(false).optional(),
}).refine((p) => isOrderedAgeRange(p.age_min, p.age_max), { message: "Choose a valid age range", path: ["age_max"] });

function audienceAcceptsGender(audience: string[], gender: string): boolean {
  if (!audience || audience.length === 0) return true;
  if (audience.includes("everyone") || audience.includes("bisexual") || audience.includes("queer")) return true;
  if (gender === "man" && (audience.includes("men") || audience.includes("gay men"))) return true;
  if (gender === "woman" && (audience.includes("women") || audience.includes("lesbian women"))) return true;
  if (gender === "non-binary" && audience.includes("non-binary")) return true;
  if (gender === "self-describe" && (audience.includes("non-binary") || audience.includes("everyone") || audience.includes("bisexual") || audience.includes("queer"))) return true;
  return false;
}

// Padel-only directory: every profile is a padel player, so "padel" is always
// a shared intent. Legacy dating/friendship intents are ignored entirely.
function deriveIntents(_p: { intents?: string[] | null; looking_for?: string | null }): string[] {
  return ["padel"];
}
function sharedIntents(a: Profile, b: Profile): string[] {
  const av = new Set(deriveIntents(a));
  return deriveIntents(b).filter((x) => av.has(x));
}

function stripPrivateFields(p: Profile): any {
  const clone = { ...p } as any;
  delete clone.interested_in;
  delete clone.partner_interested_in;
  delete clone.friend_interested_in;
  delete clone.age_min;
  delete clone.age_max;
  delete clone.sexual_orientation;
  return clone;
}

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("profiles" as never)
      .select("*")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Profile | null) ?? null;
  });

export const upsertMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ProfileInput.parse(d))
  .handler(async ({ data, context }) => {
    const row = { ...data, user_id: context.userId, is_seed: false };
    const { data: existing } = await context.supabase
      .from("profiles" as never)
      .select("id, photo_url")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (existing) {
      const { data: updated, error } = await context.supabase
        .from("profiles" as never)
        .update(row as never)
        .eq("user_id", context.userId)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      const previous = existing as { photo_url?: string | null };
      if (previous.photo_url && previous.photo_url !== data.photo_url) {
        const { removeWithdrawnPhoto } = await import("./photo-cleanup.server");
        await removeWithdrawnPhoto(previous.photo_url, context.userId);
      }
      if (data.photo_url && previous.photo_url !== data.photo_url) {
        const { schedulePhotoThumbnails } = await import("./photo-delivery.server");
        schedulePhotoThumbnails(getRequest(), data.photo_url, context.userId);
      }
      return updated as Profile;
    }
    const { data: inserted, error } = await context.supabase
      .from("profiles" as never)
      // First profile creation follows account signup, where the EULA was accepted.
      .insert({ ...row, terms_accepted_at: new Date().toISOString() } as never)

      .select("*")
      .single();
    if (error) throw new Error(error.message);
    if (data.photo_url) {
      const { schedulePhotoThumbnails } = await import("./photo-delivery.server");
      schedulePhotoThumbnails(getRequest(), data.photo_url, context.userId);
    }
    return inserted as Profile;
  });

export const setAwayStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ away_until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles" as never)
      .update({ away_until: data.away_until } as never)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setMyAvailability = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ availability: z.array(z.string().min(1).max(40)).max(10) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles" as never)
      .update({ availability: data.availability } as never)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setWorldMode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ world_mode: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles" as never)
      .update({ world_mode: data.world_mode } as never)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

async function moderatePhotoWithAi(photoUrl: string): Promise<{ verdict: "approved" | "rejected"; reason: string }> {
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) {
    // Fail-open if AI isn't configured; community reports still cover it.
    return { verdict: "approved", reason: "ai_unavailable" };
  }
  try {
    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
      },
      body: JSON.stringify({
        model: "google/gemini-3.8-flash",
        messages: [
          {
            role: "system",
            content:
              "You moderate profile photos for a padel social app. Reject photos that contain: nudity, sexual content, explicit or suggestive poses, exposed genitals or breasts, hateful symbols, weapons used threateningly, graphic violence, illegal drug use, or clearly minor children shown alone as the main subject. Photos of people in normal clothing (including sportswear, swimwear on a beach/court context), group photos, or non-people photos (pets, scenery) are fine. Respond with ONLY compact JSON: {\"verdict\":\"approved\"|\"rejected\",\"reason\":\"short reason\"}",
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Moderate this profile photo." },
              { type: "image_url", image_url: { url: photoUrl } },
            ],
          },
        ],
      }),
    });
    if (!res.ok) return { verdict: "approved", reason: `ai_error_${res.status}` };
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const text = json.choices?.[0]?.message?.content ?? "";
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return { verdict: "approved", reason: "ai_no_json" };
    const parsed = JSON.parse(match[0]) as { verdict?: string; reason?: string };
    if (parsed.verdict === "rejected") {
      return { verdict: "rejected", reason: String(parsed.reason ?? "inappropriate").slice(0, 200) };
    }
    return { verdict: "approved", reason: String(parsed.reason ?? "ok").slice(0, 200) };
  } catch {
    return { verdict: "approved", reason: "ai_exception" };
  }
}

export const updateMyPhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ photo_url: z.string().min(1).max(2000) }).parse(d))
  .handler(async ({ data, context }) => {
    const moderation = await moderatePhotoWithAi(data.photo_url);
    const { data: previous } = await context.supabase.from("profiles").select("photo_url").eq("user_id", context.userId).maybeSingle();
    if (moderation.verdict === "rejected") {
      throw new Error(
        `Photo rejected by automated review: ${moderation.reason}. Please choose a different photo. If you believe this is a mistake, contact support.`,
      );
    }
    const { error } = await context.supabase
      .from("profiles" as never)
      .update({
        photo_url: data.photo_url,
        photo_moderation_status: "approved",
        photo_moderation_reason: moderation.reason,
      } as never)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    if (previous?.photo_url && previous.photo_url !== data.photo_url) {
      const { removeWithdrawnPhoto } = await import("./photo-cleanup.server");
      await removeWithdrawnPhoto(previous.photo_url, context.userId);
    }
    const { schedulePhotoThumbnails } = await import("./photo-delivery.server");
    schedulePhotoThumbnails(getRequest(), data.photo_url, context.userId);
    return { ok: true };
  });


function overlapCount(a: string[], b: string[]) {
  const bs = new Set(b.map((x) => x.toLowerCase()));
  return a.filter((x) => bs.has(x.toLowerCase())).length;
}

function scoreCandidate(me: Profile, c: Profile) {
  const reasons: string[] = [];
  let score = 0;

  // Category buckets (0-100 each)
  let playingStyle = 0;
  let personality = 0;
  let lifestyle = 0;
  let vibe = 0;

  const intentOverlapRaw = sharedIntents(me, c);
  if (intentOverlapRaw.length === 0) return { score: 0, reasons, categories: { playingStyle: 0, personality: 0, lifestyle: 0, vibe: 0 } };
  // For each social intent (relationship/friend), check gender-audience both ways.
  // If it fails, drop just that intent, don't reject the whole person, because they may
  // still be a great padel partner or friend.
  const passesAudience = (kind: "relationship" | "friend") => {
    const myAudience = kind === "relationship" ? me.partner_interested_in : me.friend_interested_in;
    const theirAudience = kind === "relationship" ? c.partner_interested_in : c.friend_interested_in;
    const myAud = (myAudience && myAudience.length > 0) ? myAudience : (me.interested_in as string[]);
    const theirAud = (theirAudience && theirAudience.length > 0) ? theirAudience : (c.interested_in as string[]);
    return audienceAcceptsGender(myAud, c.gender) && audienceAcceptsGender(theirAud, me.gender);
  };
  const intentOverlap = intentOverlapRaw.filter((s) => {
    if (s === "relationship") return passesAudience("relationship");
    if (s === "friend") return passesAudience("friend");
    return true; // padel has no gender-audience gate
  });
  if (intentOverlap.length === 0) return { score: 0, reasons, categories: { playingStyle: 0, personality: 0, lifestyle: 0, vibe: 0 } };

  score += 6;

  // Age is not part of matching: padel is for every age.
  score += 22;

  const levelGap = Math.abs((LEVEL_IDX[me.level] ?? 0) - (LEVEL_IDX[c.level] ?? 0));
  if (levelGap === 0) { score += 18; reasons.push("Same padel level, fair match"); playingStyle += 40; }
  else if (levelGap === 1) { score += 12; reasons.push("Close padel levels"); playingStyle += 28; }
  else if (levelGap === 2) { score += 4; playingStyle += 12; }
  else { playingStyle += 5; }

  const loc = locationAffinity(me.locations ?? [], c.locations ?? []);
  const za = zoneAffinity(me.zone, c.zone);
  if (loc.score === 0) {
    score += 16;
    reasons.push(`Both play in ${loc.sharedCity}`);
    lifestyle += 30;
  } else if (za === 0 && me.zone) {
    score += 14;
    reasons.push(`Both in ${me.zone}`);
    lifestyle += 26;
  } else {
    // No shared city or zone, still show them, just no location bonus.
    // (Previously we hard-filtered these out, which hid people you actually know.)
    score += 2;
    lifestyle += 8;
  }

  const langs = languageOverlap(me.languages ?? [], c.languages ?? []);
  if (langs.length > 0) {
    score += Math.min(10, langs.length * 5);
    reasons.push(`Speak ${langs.slice(0, 3).join(", ")}`);
    lifestyle += Math.min(25, langs.length * 12);
  }

  // Checks every nationality each player has (up to two each).
  const ca = bestCultureAffinity(nationalityList(me), nationalityList(c));
  if (ca.level === 0) { score += 10; reasons.push(`Both ${ca.a}`); lifestyle += 20; }
  else if (ca.level === 1) { score += 8; reasons.push(`${ca.a} × ${ca.b}, neighboring cultures`); lifestyle += 16; }

  let priorityScore = 0;
  const shared: string[] = [];
  me.priorities.slice(0, 5).forEach((p, i) => {
    const j = c.priorities.indexOf(p);
    if (j !== -1 && j < 5) {
      priorityScore += (5 - i) + (5 - j);
      shared.push(p);
    }
  });
  score += Math.min(36, priorityScore * 2);
  if (shared.length >= 2) reasons.push(`Shared values: ${shared.slice(0, 3).join(", ")}`);
  personality += Math.min(55, priorityScore * 3);

  const traitOverlap = overlapCount(me.personal_traits ?? [], c.personal_traits ?? []);
  if (traitOverlap > 0) {
    personality += Math.min(30, traitOverlap * 10);
  }

  // Padel-style overlap
  const styleOverlap = overlapCount(me.padel_style ?? [], c.padel_style ?? []);
  if (styleOverlap > 0) {
    playingStyle += Math.min(25, styleOverlap * 12);
  }
  if (me.court_side && c.court_side) {
    if (me.court_side === "both" || c.court_side === "both" || me.court_side === c.court_side) {
      playingStyle += 10;
    }
  }
  // Legacy only: nobody can turn this on any more, but pairs who both had it
  // before it left the profile keep the score they were shown.
  if (me.mixed_doubles && c.mixed_doubles) playingStyle += 8;
  if (me.free_court_access || c.free_court_access) playingStyle += 8;

  // Normalize each category to 0-100 with a generous baseline so decent matches look good
  playingStyle = Math.min(100, Math.round(playingStyle * 1.4 + 20));
  personality = Math.min(100, Math.round(personality * 1.6 + 15));
  lifestyle = Math.min(100, Math.round(lifestyle * 1.3 + 18));
  vibe = 0; // filled in by QA bonus in getDiscoverFeed

  return { score: Math.min(100, score), reasons, categories: { playingStyle, personality, lifestyle, vibe } };
}

export const getDiscoverFeed = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ world: z.boolean().optional(), visit: z.string().min(3).max(200).optional(), ages: z.object({ min: z.number().int().min(18).max(99), max: z.number().int().min(18).max(99) }).optional() }).optional().parse(d) ?? {})
  .handler(async ({ data, context }) => {
    // Viewing one community (one of mine, or one I'm visiting) replaces World.
    const visit = data?.visit;
    const world = !visit && data?.world === true;
    const { data: meRow, error: meErr } = await context.supabase
      .from("profiles" as never)
      .select("*")
      .eq("user_id", context.userId)
      .maybeSingle();
    // Never treat a transient read failure as "no profile", that would bounce
    // an existing user back into onboarding.
    if (meErr) throw new Error(meErr.message);
    const me = meRow as Profile | null;
    if (!me) return { me: null, candidates: [] as Array<Profile & { score: number; reasons: string[]; liked: boolean }> };

    // Run all six independent lookups in parallel, previously sequential, which
    // stacked 5+ round-trips on top of each other on every grid load.
    const [
      { data: candRows },
      { data: myLikes },
      { data: myBlocks },
      { data: myHides },
      { data: hidesOfMe },
      { data: blocksOfMe },
    ] = await Promise.all([
      context.supabase
        .from("profiles" as never)
        .select("*")
        .is("suspended_at", null)
        .neq("id", me.id),
      context.supabase
        .from("likes" as never)
        .select("liked_profile_id")
        .eq("liker_profile_id", me.id),
      context.supabase
        .from("blocks" as never)
        .select("blocked_profile_id")
        .eq("blocker_profile_id", me.id),
      context.supabase
        .from("hides" as never)
        .select("hidden_profile_id, category")
        .eq("hider_profile_id", me.id),
      context.supabase
        .from("hides" as never)
        .select("hider_profile_id, category")
        .eq("hidden_profile_id", me.id),
      context.supabase
        .from("blocks" as never)
        .select("blocker_profile_id")
        .eq("blocked_profile_id", me.id),
    ]);
    const blockedSet = new Set<string>([
      ...((myBlocks as Array<{ blocked_profile_id: string }> | null) ?? []).map((b) => b.blocked_profile_id),
      ...((blocksOfMe as Array<{ blocker_profile_id: string }> | null) ?? []).map((b) => b.blocker_profile_id),
    ]);
    const hiddenMap = new Map<string, Set<string>>();
    ((myHides as Array<{ hidden_profile_id: string; category: string }> | null) ?? []).forEach((h) => {
      const set = hiddenMap.get(h.hidden_profile_id) ?? new Set<string>();
      set.add(h.category);
      hiddenMap.set(h.hidden_profile_id, set);
    });
    ((hidesOfMe as Array<{ hider_profile_id: string; category: string }> | null) ?? []).forEach((h) => {
      const set = hiddenMap.get(h.hider_profile_id) ?? new Set<string>();
      set.add(h.category);
      hiddenMap.set(h.hider_profile_id, set);
    });
    const likedSet = new Set(((myLikes as Array<{ liked_profile_id: string }> | null) ?? []).map((l) => l.liked_profile_id));

    // Strict city gate: only show people who share at least one city with me
    // (either a location city or my zone). People will not fly to play.
    const { decodeLocation } = await import("./types");
    const myCities = new Set<string>();
    (me.locations ?? []).forEach((l) => {
      const d = decodeLocation(l);
      if (d.city) myCities.add(d.city.trim().toLowerCase());
    });
    if (me.zone) myCities.add(me.zone.trim().toLowerCase());

    const { sharesMyArea } = await import("./area-match");
    // Area gate: La Moraleja players see only La Moraleja players (World shows all).
    const gateFrom = visit ? { locations: [visit] } : me;
    const sharesMyCity = (c: Profile) => sharesMyArea(gateFrom, c);
    // Visiting someone else's community lists all its members, matching the directory count.
    const { isVisitingOther } = await import("./communities");
    const visitingOther = isVisitingOther(visit, me.locations);

    const candidates = ((candRows as Profile[] | null) ?? []).filter((c) => {
      if (blockedSet.has(c.id)) return false;
      const cats = hiddenMap.get(c.id);
      if (cats && cats.has("all")) return false;
      if (world) return true;
      return sharesMyCity(c);
    }).map((c) => ({
      ...c,
      hidden_categories: Array.from(hiddenMap.get(c.id) ?? []),
      near_me: sharesMyCity(c),
    }));


    // QA affinity: compute in the database via SECURITY DEFINER RPC.
    // Previously we shipped every candidate's 1536-dim answer embeddings (~6KB each)
    // to the app, then scored client-side, the single largest slow query.
    // Now the DB returns just numeric summaries per candidate.
    const candIdList = candidates.map((c) => c.id);
    type QaScore = { profile_id: string; qa_bonus: number; q_same: number; q_close: number; q_shared: number };
    const qaScoreByProfile = new Map<string, QaScore>();
    if (candIdList.length > 0) {
      const { data: qaScoreRows } = await context.supabase.rpc(
        "qa_affinity_scores" as never,
        { _me_id: me.id, _ids: candIdList } as never,
      );
      ((qaScoreRows as QaScore[] | null) ?? []).forEach((r) => {
        qaScoreByProfile.set(r.profile_id, r);
      });
    }

    // ---- Learned personal weights from user feedback ----
    // Positive signals: 4-5 star match ratings + thumbs-up on AI compat.
    // Negative signals: 1-2 star match ratings + thumbs-down.
    // For each signal, extract the other profile's priorities/personal_traits/padel_style
    // and increment/decrement a per-tag weight for THIS user.
    const [fbRes, ratingRes] = await Promise.all([
      context.supabase
        .from("compatibility_feedback" as never)
        .select("subject_profile_id, thumbs")
        .eq("rater_profile_id", me.id)
        .limit(500),
      context.supabase
        .from("match_ratings" as never)
        .select("rated_profile_id, stars")
        .eq("rater_profile_id", me.id)
        .limit(500),
    ]);
    type Signal = { profileId: string; weight: number };
    const signals: Signal[] = [];
    ((fbRes.data as Array<{ subject_profile_id: string; thumbs: number }> | null) ?? []).forEach((r) => {
      signals.push({ profileId: r.subject_profile_id, weight: r.thumbs === 1 ? 1 : -1 });
    });
    ((ratingRes.data as Array<{ rated_profile_id: string; stars: number }> | null) ?? []).forEach((r) => {
      if (r.stars >= 4) signals.push({ profileId: r.rated_profile_id, weight: r.stars === 5 ? 2 : 1 });
      else if (r.stars <= 2) signals.push({ profileId: r.rated_profile_id, weight: r.stars === 1 ? -2 : -1 });
    });
    const tagWeights = new Map<string, number>(); // key: "kind:value"
    let learnedCount = 0;
    if (signals.length > 0) {
      const sigIds = new Set(signals.map((s) => s.profileId));
      const byId = new Map<string, { priorities: string[]; personal_traits: string[]; padel_style: string[] }>();
      ((candRows as Profile[] | null) ?? []).filter((p) => sigIds.has(p.id)).forEach((p) => {
        byId.set(p.id, {
          priorities: p.priorities ?? [],
          personal_traits: p.personal_traits ?? [],
          padel_style: p.padel_style ?? [],
        });
      });
      signals.forEach(({ profileId, weight }) => {
        const p = byId.get(profileId);
        if (!p) return;
        learnedCount++;
        const bump = (kind: string, list: string[]) => {
          list.forEach((v) => {
            const k = `${kind}:${v}`;
            tagWeights.set(k, (tagWeights.get(k) ?? 0) + weight);
          });
        };
        bump("prio", p.priorities);
        bump("trait", p.personal_traits);
        bump("style", p.padel_style);
      });
      // Clamp to ±4 so a few strong signals don't dominate deterministic scoring.
      tagWeights.forEach((v, k) => tagWeights.set(k, Math.max(-4, Math.min(4, v))));
    }
    const personalBoost = (c: Profile): { delta: number; reason: string | null } => {
      if (tagWeights.size === 0) return { delta: 0, reason: null };
      let delta = 0;
      let posHits = 0;
      let negHits = 0;
      const posTags: string[] = [];
      const applyList = (kind: string, list: string[]) => {
        list.forEach((v) => {
          const w = tagWeights.get(`${kind}:${v}`) ?? 0;
          if (w === 0) return;
          delta += w;
          if (w > 0) { posHits++; if (posTags.length < 3) posTags.push(v); }
          else negHits++;
        });
      };
      applyList("prio", c.priorities ?? []);
      applyList("trait", c.personal_traits ?? []);
      applyList("style", c.padel_style ?? []);
      // Cap the total learned nudge so it complements (not replaces) deterministic score.
      delta = Math.max(-10, Math.min(12, Math.round(delta * 0.75)));
      const reason = posHits >= 2 && posTags.length > 0
        ? `Matches what you've liked before (${posTags.slice(0, 2).join(", ")})`
        : (negHits >= 3 ? null : null);
      return { delta, reason };
    };


    const scored = candidates
            .map((c) => {
        const { score, reasons, categories } = scoreCandidate(me, c);
        const qa = qaScoreByProfile.get(c.id);
        const qaBonus = qa?.qa_bonus ?? 0;
        const qSame = qa?.q_same ?? 0;
        const qClose = qa?.q_close ?? 0;
        const qShared = qa?.q_shared ?? 0;
        const bonus = Math.min(30, qaBonus);
        const learned = personalBoost(c);
        const finalScore = Math.max(0, Math.min(100, score + bonus + learned.delta));
        const reasons2 = [...reasons];
        if (qSame >= 2) reasons2.push(`${qSame} matching answers in your Q&A`);
        else if (qClose >= 2) reasons2.push(`${qClose} similar answers in your Q&A`);
        else if (qShared >= 3) reasons2.push(`${qShared} questions both of you answered`);
        if (learned.reason) reasons2.push(learned.reason);
        const pub = stripPrivateFields(c);
        const vibe = Math.min(100, Math.round(categories.vibe + bonus * 2.5 + (qShared > 0 ? 15 : 0)));
        return { ...pub, score: finalScore, reasons: reasons2, liked: likedSet.has(c.id), categories: { ...categories, vibe }, hidden_categories: (c as unknown as { hidden_categories?: string[] }).hidden_categories ?? [], near_me: (c as unknown as { near_me?: boolean }).near_me === true };
      })

      // Never drop someone who plays in my own city, even if the heuristic
      // score lands at zero, they must stay visible in both modes.
      // World mode lists everyone; otherwise drop zero-score non-neighbours.
      .filter((c) => world || c.score > 0 || c.near_me)
      .sort((a, b) => {
        const today = new Date().toISOString().slice(0, 10);
        const aAway = (a as any).away_until && (a as any).away_until >= today ? 1 : 0;
        const bAway = (b as any).away_until && (b as any).away_until >= today ? 1 : 0;
        if (aAway !== bAway) return aAway - bAway;
        // Players in my city always rank above far-away ones, so turning World
        // mode on only adds people, it never pushes neighbours out of sight.
        if (a.near_me !== b.near_me) return a.near_me ? -1 : 1;
        return b.score - a.score;
      });


    // Override heuristic score with cached AI compatibility score when available,
    // so the badge on the profile grid matches the AI % shown on the profile card.
    const candIds = scored.map((c) => c.id);
    if (candIds.length > 0) {
      const { data: aiRows } = await context.supabase
        .from("compatibility_scores" as never)
        .select("profile_a, profile_b, score")
        .or(candIds.map((id) => {
          const [a2, b2] = me.id < id ? [me.id, id] : [id, me.id];
          return `and(profile_a.eq.${a2},profile_b.eq.${b2})`;
        }).join(","));
      const aiScoreByOther = new Map<string, number>();
      ((aiRows as Array<{ profile_a: string; profile_b: string; score: number }> | null) ?? []).forEach((r) => {
        const other = r.profile_a === me.id ? r.profile_b : r.profile_a;
        if (typeof r.score === "number") aiScoreByOther.set(other, Math.round(r.score));
      });
      if (aiScoreByOther.size > 0) {
        for (const c of scored) {
          const ai = aiScoreByOther.get(c.id);
          if (typeof ai === "number") c.score = ai;
        }
        scored.sort((a, b) => {
          if (a.near_me !== b.near_me) return a.near_me ? -1 : 1;
          return b.score - a.score;
        });
      }
    }


    return { me, candidates: scored };
  });


export const likeProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ likedProfileId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("Create your profile first");
    const { data: inserted, error } = await context.supabase
      .from("likes" as never)
      .insert({ liker_profile_id: myId, liked_profile_id: data.likedProfileId } as never)
      .select("liker_profile_id")
      .maybeSingle();
    if (error && !error.message.includes("duplicate")) throw new Error(error.message);
    // A like also follows the player, so you hear when they join a game.
    await context.supabase
      .from("favorites" as never)
      .upsert({ profile_id: myId, favorite_profile_id: data.likedProfileId } as never, { onConflict: "profile_id,favorite_profile_id", ignoreDuplicates: true } as never);
    // Check if a match was created (trigger handles reciprocal)
    const a = myId < data.likedProfileId ? myId : data.likedProfileId;
    const b = myId < data.likedProfileId ? data.likedProfileId : myId;
    const { data: m } = await context.supabase
      .from("matches" as never)
      .select("id")
      .eq("profile_a", a)
      .eq("profile_b", b)
      .maybeSingle();
    const matchId = (m as { id: string } | null)?.id ?? null;
    // Reveal the liker's name so the recipient can decide to like back.
    if (inserted && !matchId) {
      try {
        const { data: liker } = await context.supabase
          .from("profiles" as never)
          .select("first_name")
          .eq("id", myId)
          .maybeSingle();
        const name = (liker as { first_name: string | null } | null)?.first_name?.trim() || "Someone";
        await context.supabase.rpc("enqueue_notification" as never, {
          _profile_id: data.likedProfileId,
          _type: "like_received",
          _pref_column: "matches",
          _title: `${name} 👍`,
          _body: "",
          _url: `/app/grid?previewId=${myId}`,
        } as never);
      } catch (e) {
        console.warn("like nudge failed", e);
      }
    }
    return { ok: true, matchId };
  });

export const unlikeProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ likedProfileId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("No profile");
    await context.supabase
      .from("likes" as never)
      .delete()
      .eq("liker_profile_id", myId)
      .eq("liked_profile_id", data.likedProfileId);
    await context.supabase
      .from("favorites" as never)
      .delete()
      .eq("profile_id", myId)
      .eq("favorite_profile_id", data.likedProfileId);
    return { ok: true };
  });

export const getMyMatches = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: meRow } = await context.supabase
      .from("profiles" as never).select("*").eq("user_id", context.userId).maybeSingle();
    const me = meRow as Profile | null;
    const myId = me?.id;
    if (!myId) return [];
    const { data: matches } = await context.supabase
      .from("matches" as never)
      .select("*")
      .order("last_message_at", { ascending: false });
    const m = (matches as Array<{ id: string; profile_a: string; profile_b: string; created_at: string; last_message_at: string }> | null) ?? [];
    const otherIds = m.map((x) => (x.profile_a === myId ? x.profile_b : x.profile_a));
    if (otherIds.length === 0) return [];
    const matchIds = m.map((x) => x.id);
    const [{ data: profiles }, { data: reads }, { data: msgs }] = await Promise.all([
      context.supabase.from("profiles" as never).select("*").in("id", otherIds).is("suspended_at", null),
      context.supabase.from("match_reads" as never).select("match_id,last_read_at").eq("profile_id", myId).in("match_id", matchIds),
      context.supabase.from("messages" as never).select("match_id,sender_profile_id,body,created_at").in("match_id", matchIds).order("created_at", { ascending: false }),
    ]);
    const map = new Map<string, any>(((profiles as Profile[] | null) ?? []).map((p) => [p.id, stripPrivateFields(p)]));
    const readMap = new Map<string, string>(((reads as Array<{ match_id: string; last_read_at: string }> | null) ?? []).map((r) => [r.match_id, r.last_read_at]));
    const allMsgs = (msgs as Array<{ match_id: string; sender_profile_id: string; body: string; created_at: string }> | null) ?? [];
    return m.map((row) => {
      const lastRead = readMap.get(row.id) ?? "1970-01-01";
      const matchMsgs = allMsgs.filter((x) => x.match_id === row.id);
      const last = matchMsgs[0];
      const unread = matchMsgs.filter((x) => x.sender_profile_id !== myId && x.created_at > lastRead).length;
      const other = map.get(row.profile_a === myId ? row.profile_b : row.profile_a);
      const r = row as unknown as { id: string; profile_a: string; profile_b: string; created_at: string; last_message_at: string; initiator_profile_id?: string | null; accepted_at?: string | null };
      const isPending = !!r.initiator_profile_id && !r.accepted_at;
      const iInitiated = r.initiator_profile_id === myId;
      return {
        match_id: row.id,
        created_at: row.created_at,
        last_message_at: row.last_message_at,
        last_message: last ? { body: last.body, created_at: last.created_at, from_me: last.sender_profile_id === myId } : null,
        unread,
        other,
        shared_intents: other ? sharedIntents(me, other) : [],
        pending: isPending,
        pending_incoming: isPending && !iInitiated,
        pending_outgoing: isPending && iInitiated,
      };
    }).filter((x) => x.other);
  });


export const sendIntroMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ targetProfileId: z.string().uuid(), body: z.string().min(1).max(300) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: res, error } = await context.supabase.rpc("send_intro_message" as never, {
      _target_profile_id: data.targetProfileId,
      _body: data.body,
    } as never);
    if (error) throw new Error(error.message);
    return { matchId: res as unknown as string };
  });

export const respondToIntro = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ matchId: z.string().uuid(), accept: z.boolean() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("respond_to_intro" as never, {
      _match_id: data.matchId,
      _accept: data.accept,
    } as never);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteMatchThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ matchId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("delete_match_thread" as never, {
      _match_id: data.matchId,
    } as never);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const markMatchRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ matchId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) return { ok: false };
    await context.supabase
      .from("match_reads" as never)
      .upsert({ match_id: data.matchId, profile_id: myId, last_read_at: new Date().toISOString() } as never, { onConflict: "match_id,profile_id" } as never);
    return { ok: true };
  });

export const getMatchDetail = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ matchId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("No profile");
    const { data: match } = await context.supabase
      .from("matches" as never).select("*").eq("id", data.matchId).maybeSingle();
    const mr = match as { id: string; profile_a: string; profile_b: string } | null;
    if (!mr) throw new Error("Match not found");
    const otherId = mr.profile_a === myId ? mr.profile_b : mr.profile_a;
    const { data: other } = await context.supabase
      .from("profiles" as never).select("*").eq("id", otherId).maybeSingle();
    if (!other) throw new Error("Other profile not found");
    const { data: myFull } = await context.supabase
      .from("profiles" as never).select("*").eq("id", myId).maybeSingle();
    const { data: messages } = await context.supabase
      .from("messages" as never).select("*").eq("match_id", data.matchId).order("created_at", { ascending: true });
    const { data: otherRead } = await context.supabase
      .from("match_reads" as never).select("last_read_at").eq("match_id", data.matchId).eq("profile_id", otherId).maybeSingle();
    const meP = (myFull ?? {}) as Profile;
    const otP = other as Profile;
    const overlap = (a?: string[] | null, b?: string[] | null) => {
      const bs = new Set((b ?? []).map((x) => x.toLowerCase()));
      return (a ?? []).filter((x) => bs.has(x.toLowerCase()));
    };
    const shared = {
      priorities: overlap(meP.priorities, otP.priorities),
      personal_traits: overlap(meP.personal_traits, otP.personal_traits),
      padel_style: overlap(meP.padel_style, otP.padel_style),
      languages: overlap(meP.languages, otP.languages),
    };
    return {
      match_id: mr.id,
      my_profile_id: myId,
      other: stripPrivateFields(other as Profile) as unknown as Profile,
      shared,
      shared_intents: sharedIntents(meP, otP),
      other_last_read_at: ((otherRead as { last_read_at: string } | null)?.last_read_at) ?? null,
      messages: ((messages as Array<{ id: string; match_id: string; sender_profile_id: string; body: string; created_at: string; edited_at: string | null }> | null) ?? []),
    };
  });

export const sendMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ matchId: z.string().uuid(), body: z.string().min(1).max(2000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("No profile");
    const { error } = await context.supabase
      .from("messages" as never)
      .insert({ match_id: data.matchId, sender_profile_id: myId, body: data.body } as never);
    if (error) throw new Error(error.message);

    // Auto-reply from seed players to keep the demo chat alive
    const { data: match } = await context.supabase
      .from("matches" as never).select("*").eq("id", data.matchId).maybeSingle();
    const mr = match as { profile_a: string; profile_b: string } | null;
    if (mr) {
      const otherId = mr.profile_a === myId ? mr.profile_b : mr.profile_a;
      const { data: other } = await context.supabase
        .from("profiles" as never).select("is_seed, first_name").eq("id", otherId).maybeSingle();
      const o = other as { is_seed: boolean; first_name: string } | null;
      if (o?.is_seed) {
        const replies = [
          `Nice to meet you! When works to play?`,
          `Hola! I'm free Tuesday or Thursday evening, courts in your zone?`,
          `Let's book on Playtomic 👌`,
          `Game on. Level honest, I warn you 😅`,
          `Saturday morning? I know a good club.`,
        ];
        const reply = replies[Math.floor(Math.random() * replies.length)];
        await context.supabase
          .from("messages" as never)
          .insert({ match_id: data.matchId, sender_profile_id: otherId, body: reply } as never);
      }
    }
    return { ok: true };
  });

export const editMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ messageId: z.string().uuid(), body: z.string().min(1).max(2000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("No profile");
    const { error } = await context.supabase
      .from("messages" as never)
      .update({ body: data.body, edited_at: new Date().toISOString() } as never)
      .eq("id", data.messageId)
      .eq("sender_profile_id", myId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ messageId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("No profile");
    const { error } = await context.supabase
      .from("messages" as never)
      .delete()
      .eq("id", data.messageId)
      .eq("sender_profile_id", myId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });


export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return completeAccountDeletion({
      removePhotos: async () => {
        // Photos, gear uploads and their small copies sit in the authenticated
        // user's folder in each store.
        const removeFolder = async (folder: string, bucket = supabaseAdmin.storage.from("padel-photos")): Promise<void> => {
          while (true) {
            const { data: files, error } = await bucket.list(folder, { limit: 100 });
            if (error) throw new Error("Couldn't remove your photos. Please retry deletion.");
            if (!files?.length) return;
            const paths: string[] = [];
            for (const file of files) {
              if (!file.id) await removeFolder(`${folder}/${file.name}`, bucket);
              else paths.push(`${folder}/${file.name}`);
            }
            if (!paths.length) return;
            const { error: removeError } = await bucket.remove(paths);
            if (removeError) throw new Error("Couldn't remove your photos. Please retry deletion.");
          }
        };
        await removeFolder(context.userId);
        await removeFolder(context.userId, supabaseAdmin.storage.from("connect-photos"));
        await removeFolder(context.userId, supabaseAdmin.storage.from("community-logos"));
        const { THUMB_BUCKET } = await import("./photo-thumbs");
        await removeFolder(context.userId, supabaseAdmin.storage.from(THUMB_BUCKET));
      },
      removeProfile: async () => {
        const { error } = await context.supabase.rpc("delete_my_account_data" as never, {} as never);
        if (error) throw new Error("Couldn't delete your profile. Please retry deletion.");
      },
      removeIdentity: async () => {
        const { error } = await supabaseAdmin.auth.admin.deleteUser(context.userId);
        if (error) throw new Error("Your profile was removed, but account deletion is not complete. Please retry deletion or contact us from Support.");
      },
    });
  });

export const blockProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ blockedProfileId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("No profile");
    await context.supabase.rpc("cleanup_relationship_with" as never, { _other: data.blockedProfileId } as never);
    const { error } = await context.supabase
      .from("blocks" as never)
      .insert({ blocker_profile_id: myId, blocked_profile_id: data.blockedProfileId } as never);
    if (error && !error.message.includes("duplicate")) throw new Error(error.message);
    // Give the blocker's photos new private links so any link the blocked
    // player saved stops working. Best effort: the block itself already holds.
    try {
      const { rotateOwnedPhotoLinks } = await import("./photo-cleanup.server");
      await rotateOwnedPhotoLinks(context.userId, myId);
    } catch (e) {
      console.error("[block] photo link rotation failed", e instanceof Error ? e.message : e);
    }
    return { ok: true };
  });

export const hideProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      hiddenProfileId: z.string().uuid(),
      category: z.enum(["padel", "friend", "relationship", "partner", "all"]).default("all"),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("No profile");
    const { error } = await context.supabase
      .from("hides" as never)
      .insert({ hider_profile_id: myId, hidden_profile_id: data.hiddenProfileId, category: data.category } as never);
    if (error && !error.message.includes("duplicate")) throw new Error(error.message);
    return { ok: true };
  });

export const unhideProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      hiddenProfileId: z.string().uuid(),
      category: z.enum(["padel", "friend", "relationship", "partner", "all"]).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("No profile");
    let q = context.supabase.from("hides" as never).delete()
      .eq("hider_profile_id", myId)
      .eq("hidden_profile_id", data.hiddenProfileId);
    if (data.category) q = q.eq("category", data.category);
    const { error } = await q;
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const unblockProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ blockedProfileId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("No profile");
    const { error } = await context.supabase
      .from("blocks" as never).delete()
      .eq("blocker_profile_id", myId)
      .eq("blocked_profile_id", data.blockedProfileId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getHiddenAndBlocked = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) return { hidden: [], blocked: [] };
    const { data: hides } = await context.supabase
      .from("hides" as never)
      .select("hidden_profile_id, category, created_at")
      .eq("hider_profile_id", myId);
    const { data: blocks } = await context.supabase
      .from("blocks" as never)
      .select("blocked_profile_id, created_at")
      .eq("blocker_profile_id", myId);
    const hideRows = (hides as Array<{ hidden_profile_id: string; category: string; created_at: string }> | null) ?? [];
    const blockRows = (blocks as Array<{ blocked_profile_id: string; created_at: string }> | null) ?? [];
    const ids = Array.from(new Set([...hideRows.map((h) => h.hidden_profile_id), ...blockRows.map((b) => b.blocked_profile_id)]));
    let profileMap = new Map<string, { id: string; first_name: string; photo_url: string | null; zone: string | null }>();
    if (ids.length > 0) {
      const { data: profs } = await context.supabase
        .from("profiles" as never)
        .select("id, first_name, photo_url, zone")
        .in("id", ids);
      ((profs as Array<{ id: string; first_name: string; photo_url: string | null; zone: string | null }> | null) ?? []).forEach((p) => profileMap.set(p.id, p));
    }
    const hidden = hideRows.map((h) => ({ ...profileMap.get(h.hidden_profile_id), profile_id: h.hidden_profile_id, category: h.category, created_at: h.created_at }));
    const blocked = blockRows.map((b) => ({ ...profileMap.get(b.blocked_profile_id), profile_id: b.blocked_profile_id, created_at: b.created_at }));
    return { hidden, blocked };
  });

export const reportProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ reportedProfileId: z.string().uuid(), reason: z.string().min(3).max(500) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("handle_report" as never, {
      _reported: data.reportedProfileId,
      _reason: data.reason,
      _category: null,
    } as never);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const submitFeedback = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      message: z.string().trim().min(3).max(2000),
      rating: z.number().int().min(1).max(5).nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myProfileId = (me as { id: string } | null)?.id ?? null;
    const { error } = await context.supabase
      .from("feedback" as never)
      .insert({
        user_id: context.userId,
        profile_id: myProfileId,
        message: data.message,
        rating: data.rating ?? null,
      } as never);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const confirmPlayed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ matchId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("No profile");
    const { error } = await context.supabase
      .from("played_confirmations" as never)
      .insert({ match_id: data.matchId, profile_id: myId } as never);
    if (error && !error.message.includes("duplicate")) throw new Error(error.message);
    return { ok: true };
  });

export const reportNoShow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ matchId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("No profile");
    const { data: match } = await context.supabase
      .from("matches" as never).select("*").eq("id", data.matchId).maybeSingle();
    const mr = match as { profile_a: string; profile_b: string } | null;
    if (!mr) throw new Error("Match not found");
    const otherId = mr.profile_a === myId ? mr.profile_b : mr.profile_a;
    const { error } = await context.supabase
      .from("no_shows" as never)
      .insert({ match_id: data.matchId, reporter_profile_id: myId, reported_profile_id: otherId } as never);
    if (error && !error.message.includes("duplicate")) throw new Error(error.message);
    return { ok: true };
  });

export const getPlayedStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ matchId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) return { iConfirmed: false, count: 0 };
    const { data: rows } = await context.supabase
      .from("played_confirmations" as never)
      .select("profile_id")
      .eq("match_id", data.matchId);
    const list = ((rows as Array<{ profile_id: string }> | null) ?? []);
    return {
      iConfirmed: list.some((r) => r.profile_id === myId),
      count: list.length,
    };
  });

// ============================================================
// Ongoing AI-generated compatibility Q&A
// ============================================================

function normalizeAnswer(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 200);
}

/**
 * Last half-week question slot the player answered (slotKey in daily-questions.ts),
 * when a "No thanks" pause ends and when the player joined (ms), so the timing
 * follows the account across devices.
 */
export const getMyQuestionSlot = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("profiles")
      .select("daily_question_slot, questions_snoozed_until, created_at").eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error("Couldn't load today's answer status");
    const until = data?.questions_snoozed_until ? Date.parse(data.questions_snoozed_until) : NaN;
    const joined = data?.created_at ? Date.parse(data.created_at) : NaN;
    return {
      slot: data?.daily_question_slot ?? null,
      snoozedUntil: Number.isFinite(until) ? until : null,
      joinedAt: Number.isFinite(joined) ? joined : null,
    };
  });

/** "No thanks" on the Home question card: pause questions for a week. */
export const snoozeMyQuestions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("snooze_my_questions" as never);
    if (error) throw new Error("Couldn't pause questions");
    const until = Date.parse(String(data));
    return { snoozedUntil: Number.isFinite(until) ? until : Date.now() };
  });

export const getMyQaAnswers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) return [] as Array<{ id: string; question: string; category: string; answer: string; created_at: string }>;
    const { data } = await context.supabase
      .from("qa_answers" as never)
      .select("id, question, category, answer, created_at")
      .eq("profile_id", myId)
      .order("created_at", { ascending: false });
    return (data as Array<{ id: string; question: string; category: string; answer: string; created_at: string }> | null) ?? [];
  });

export const submitQaAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      question: z.string().trim().min(3).max(400),
      category: z.string().trim().min(1).max(40).default("general"),
      answer: z.string().trim().min(1).max(400),
      slot: z.string().regex(/^\d{4}-\d{2}-\d{2}-(am|pm)$/).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("Create your profile first");
    // Save atomically: failed updates never destroy the previous answer.
    // Fast tap answers do not wait for optional embedding generation.
    const { error } = await context.supabase.rpc("save_my_qa_answer_slot", {
      _question: data.question, _category: data.category, _answer: data.answer,
      _slot: data.slot ?? null,
    } as never);
    if (error) throw new Error(error.message);
    // Answers update the feed, but saved AI reads stay reusable.
    return { ok: true };
  });


// ===================== Admin =====================

export const getIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("user_roles" as never)
      .select("id")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    return Boolean(data);
  });

export const getAdminStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: role } = await context.supabase
      .from("user_roles" as never)
      .select("id")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (!role) throw new Error("Forbidden");

    // Admin dashboard aggregates require the service role key, which is not
    // available on Lovable Cloud. Return a stub instead of crashing.
    return {
      counts: { users: 0, signups: 0, incomplete: 0, matches: 0, likes: 0, feedback: 0, reports: 0 },
      allSignups: [] as Array<{
        user_id: string; email: string | null; signed_up_at: string; last_sign_in_at: string | null;
        email_confirmed: boolean; profile_completed: boolean; first_name: string | null;
        age: number | null; zone: string | null; suspended: boolean;
      }>,
      recentFeedback: [] as Array<{ id: string; rating: number; message: string; created_at: string }>,
      unavailable: true as const,
    };
  });


// AI-generated compatibility summary between me and another profile.
// Cached in compatibility_scores to keep it cheap and stable.
export const getAiCompatibility = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ otherProfileId: z.string().uuid(), lang: z.enum(["en", "es", "fr"]).optional().default("en") }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: meRow } = await context.supabase
      .from("profiles" as never).select("*").eq("user_id", context.userId).maybeSingle();
    const me = meRow as Profile | null;
    if (!me) throw new Error("Create your profile first");
    if (me.id === data.otherProfileId) throw new Error("Cannot compare to yourself");

    const [a, b] = me.id < data.otherProfileId ? [me.id, data.otherProfileId] : [data.otherProfileId, me.id];
    const otherId = data.otherProfileId;

    // Load everything in parallel, this card opens on every profile tap.
    // Raw answers stay server-only; caller is authenticated and the target is
    // checked through user-scoped profile access + block check below.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [cachedRes, otherRes, blocksRes, qaRes, verifiedRes] = await Promise.all([
      context.supabase.from("compatibility_scores" as never)
        .select("score, blurb, reasons, friction, sub_scores, model_version, created_at")
        .eq("profile_a", a).eq("profile_b", b).maybeSingle(),
      context.supabase.from("profiles" as never).select("*").eq("id", otherId).maybeSingle(),
      context.supabase.from("blocks").select("id")
        .or(`and(blocker_profile_id.eq.${me.id},blocked_profile_id.eq.${otherId}),and(blocker_profile_id.eq.${otherId},blocked_profile_id.eq.${me.id})`).limit(1),
      supabaseAdmin.from("qa_answers").select("profile_id, question, answer").in("profile_id", [me.id, otherId])
        .order("created_at", { ascending: false }).limit(400),
      context.supabase.rpc("is_verified_pair" as never, { _other: otherId } as never),
    ]);
    const cached = cachedRes.data;
    const other = otherRes.data as Profile | null;
    if (!other || (other as Profile & { suspended_at?: string | null }).suspended_at) throw new Error("Profile not found");
    if (blocksRes.error || blocksRes.data?.length) throw new Error("Profile unavailable");
    if (qaRes.error) throw new Error("Couldn't load compatibility. Please retry.");
    const qa = qaRes.data ?? [];
    const myQaCount = qa.filter((r) => r.profile_id === me.id).length;
    const myQA = qa.filter((r) => r.profile_id === me.id).slice(0, 60);
    // Only what the viewer may learn about the other player reaches the AI,
    // so the summary can never reveal a private answer.
    const { disclosableAnswers } = await import("./personality-cards");
    const verified = (verifiedRes as { data: unknown }).data === true;
    const theirQA = disclosableAnswers(qa.filter((r) => r.profile_id === other.id), myQA, verified).slice(0, 60);
    const theirQaCount = theirQA.length;
    // The client only needs to know whether there is enough to score; never
    // expose how many questions someone else has answered.
    const { OFF_COURT_MIN_ANSWERS } = await import("./pair-label");
    const theirAnswersSignal = qa.filter((r) => r.profile_id === other.id).length >= OFF_COURT_MIN_ANSWERS ? OFF_COURT_MIN_ANSWERS : 0;

    // Keep generation metadata, but answering questions never expires a read.
    const myIntentsArr = ((me.intents ?? []) as string[]).slice().sort();
    const theirIntentsArr = ((other.intents ?? []) as string[]).slice().sort();
    const lang = data.lang ?? "en";
    const versionPrefix = `v16-${lang}-`;
    const versionKey = `${versionPrefix}${myIntentsArr.join(",") || "-"}|${theirIntentsArr.join(",") || "-"}|${myQaCount}x${theirQaCount}${verified ? "v" : ""}`;

    // Reuse a current-model, same-language read regardless of answer counts.
    const cachedVersion = (cached as { model_version?: string } | null)?.model_version ?? "";
    if (cached && cachedVersion.startsWith(versionPrefix)) {
      return { ...(cached as object), their_answers: theirAnswersSignal, stale: false } as unknown as { stale: boolean; their_answers: number; score: number; blurb: string; reasons: string[]; friction: string | null; sub_scores: { padel?: number; personality?: number; friend?: number; relationship?: number; headline?: string; highlights?: string[]; padel_analysis?: string; personality_analysis?: string } | null; model_version: string; created_at: string };
    }

    const summarizeProfile = (p: Profile, tag: string) => `${tag}: ${p.first_name}, ${p.age}, ${p.gender}${p.gender_custom ? ` (${p.gender_custom})` : ""}
- Padel level: ${p.level}${p.level_rating != null ? ` (Playtomic-scale ${p.level_rating})` : ""}
- Nationality: ${formatNationalities(p) || "n/a"}
- Languages: ${(p.languages ?? []).join(", ") || "n/a"}
- Looking for: padel partners
- Values (top): ${(p.priorities ?? []).slice(0, 5).join(", ") || "n/a"}
- Personal traits: ${(p.personal_traits ?? []).join(", ") || "n/a"}
- Padel style: ${(p.padel_style ?? []).join(", ") || "n/a"}
- Availability: ${(p.availability ?? []).join(", ") || "n/a"}
- Bio: ${p.bio ?? "n/a"}`;

    const qaBlock = (rows: Array<{ question: string; answer: string }>) =>
      rows.length ? rows.map((r) => `- ${r.question} → ${r.answer}`).join("\n") : "(no answers)";

    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) {
      const fallback = { score: 60, blurb: "Not enough signal to run AI compatibility right now, try again later.", reasons: [] as string[], friction: null as string | null, sub_scores: null as null | { padel?: number; personality?: number; friend?: number; relationship?: number; headline?: string; highlights?: string[]; padel_analysis?: string; personality_analysis?: string }, model_version: "fallback", created_at: new Date().toISOString() };
      return fallback;
    }

    const { generateText } = await import("ai");
    const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
    const provider = createLovableAiGatewayProvider(apiKey);
    const model = provider("google/gemini-3.8-flash");

    // App is a padel player directory only, always use teammate/friendship focus.
    void myIntentsArr; void theirIntentsArr;
    const sharedIntents: string[] = ["padel"];
    const intentGuidance = `TEAMMATE FOCUS: both want a padel partner. Weight (but do not limit to): skill level, competitiveness, schedule/availability, reliability, communication, on-court role balance (e.g. right/left side, aggressive/defensive). Also consider easy off-court rapport: shared interests, humor, values, communication style, the kind of things that make a padel friendship enjoyable over time. People with very different life situations (income, marital status, kids, career stage) can be excellent padel partners and friends, personality, shared interests, and shared experiences matter far more than surface life-stage differences.`;
    const asymNote = "";
    const extraSubs: string[] = [];


    const langInstruction = lang === "es"
      ? "Responde SIEMPRE en español."
      : lang === "fr"
        ? "Réponds TOUJOURS en français."
        : "Always reply in English.";

    const prompt = `You are a thoughtful, respectful compatibility analyst for a padel player directory app that helps players find good on-court partners and easy padel friendships. Give the reader a clear, accurate, useful read, honest, warm, diplomatic, wise and kind.

${langInstruction}

INTENT-BASED FOCUS (apply the ones that fit this pair; these are guidance, not hard rules):
${intentGuidance}
${asymNote}

Rules for judgment:
- Most people can enjoy padel together and even become good friends despite different lifestyles, life stages, ages, incomes, or family situations (single, married, with or without kids). Treat differences as normal and often enriching, not as problems. Personality, shared interests, background and shared experiences matter more than surface life-stage differences.
- Only flag something as a real consideration when the answers themselves point to a concrete thing that would actually affect playing together, getting along, or (if both want dating) building a relationship, e.g. very different available time slots, very different on-court intensity, one wants competitive tournaments and the other purely social hits.
- Distinguish COMPLEMENTARY differences (introvert + extrovert who both value calm; aggressive + defensive on court) from actual mismatches. When unsure, treat as complementary or neutral.
- Same nationality, same city, or both "open-minded / friendly / flexible" are filler, skip them.
- ANTI-HALLUCINATION: Only cite a trait, answer, or bio detail if it actually appears in the profile data above. Never invent hobbies, jobs, family status, preferences or life details. If evidence is thin, say so gently and score in the 60-70 range.
- Grade fairly on this curve: 85-100 rare and truly strong, 70-84 solid fit, 55-69 good with a couple of things to be aware of, 40-54 mixed, 0-39 poor fit.
- CRITICAL: the two sub-scores MUST match the tone of their analysis paragraphs. A 90+ score requires a genuinely enthusiastic paragraph; a 60 score requires a paragraph that explicitly names what's mixed. The blurb, reasons, and both analyses must all point at the same overall picture. Do not write a warm paragraph and then a low score, or a lukewarm paragraph and then a high score.
- The overall picture is a blend of on-court fit (padel) and off-court fit (personality). Weight them roughly equally.
- OFF-COURT DEPTH: answers to "An unexpected free afternoon…", "Over a caña after the match, you love talking about…" and "What draws you to someone in conversation?" show curiosity and conversational taste. When both lean the same way, e.g. both choose a gallery or bookshop, big ideas and debate, or being challenged in how they think, weigh it strongly in "personality": two curious minds can reach 90+ off court even when on-court fit is moderate. Shared light-hearted or lively answers are also a genuine off-court fit. Never describe either person as more or less intelligent, deep or shallow; name it as a shared taste (e.g. "both happiest debating big ideas over a caña").
- Score "padel" and "personality" independently. A pair can be excellent company and casual on court, or fierce partners who keep socialising light, let each score show that honestly.
- The "watch_out" field is OPTIONAL and should usually be null. Only fill it when there is a concrete, evidence-based thing to gently be aware of. Never fill it for lifestyle / life-stage / personality differences alone.
- Blurb should be warm, grounded, diplomatic and accurate, no flattery, no empty praise, no verdicts about their lives.

RESPECT & TONE RULES (very important):
- Language must be truthful but diplomatic, wise, and kind. Avoid strong or harsh words entirely, they are often misleading and always feel bad to read.
- Never compare one person's life situation to the other's in a way that could feel like a value judgment. Do NOT say things like "unlike them, you are single / have no kids / are not married / don't have a family". Never imply someone's life is lesser, emptier, behind, or missing something.
- Life-stage or lifestyle topics (relationship status, kids, family, religion, income, career stage, living situation, age gap) should generally NOT be mentioned. Only mention them if BOTH people clearly signalled them AND it directly affects whether they can play padel together or hang out (e.g. very different available time slots). Frame it neutrally as "your available time slots differ", never as one being better than the other.
- Do not moralize about drinking, smoking, partying, dating history, body, appearance, career choices, or income.
- Address the reader plainly as "you both" or "both of you" (never "you two") and never single out one person as the problem.
- BANNED words and phrasings: "friction", "clash", "clashing", "conflict", "mismatch" (as a label), "incompatible", "problem", "issue", "red flag", "warning", "sadly", "unfortunately", "shame", "wasted", "behind", "missing out". Use gentle phrasing like "worth being aware of", "something to check together", "differs from yours", "keep in mind".
- Also avoid empty praise: "wonderful", "amazing", "great connection", "click", "beautiful".

VOICE: FUN, PUNCHY, DISTINCTIVE (very important):
- Write like a witty padel commentator or a sharp club captain, not a therapist or a dating app. Short, vivid, a little playful.
- Use padel imagery: the glass, the bandeja, the vibora, lobs, the net, deuce, golden point, the post-match caña, tapas, early courts, floodlights.
- NEVER use romantic or dating language: no "chemistry", "click", "spark", "match made", "soulmate", "perfect pair", "connection", "love", "you two", "kindred", "duo", "together forever". Talk about padel and the post-match social, like a club captain would.
- Every message must feel different from other pairs: lead with the most specific, surprising shared detail, not the generic one.

Return ONLY valid JSON with this exact shape:
{
  "sub_scores": {
    "padel": <0-100 integer, on-court fit: level, style, intensity, availability, reliability>,
    "personality": <0-100 integer, off-court fit: values, humor, social energy, communication, shared interests>${extraSubs.length ? ", " + extraSubs.map((k) => `"${k}": <0-100 integer>`).join(", ") : ""}
  },
  "headline": "<A short, warm club story, one or two complete sentences, max 180 chars, like a club host introducing two players at the bar. Sociable and specific, grounded in real details (time of day, side, rhythm, the post-match caña or coffee). Friendly and sporty, never romantic, no nicknames, no flowery poetry, never an em dash. Example tone: 'Early courts suit you both, one covers the left, the other the right, and you both stay for a coffee after.'>",
  "highlights": [
    "<short concrete bullet, max 70 chars, referencing a REAL detail from their profiles (level, side, availability, a specific Q&A answer, a shared interest). No emojis or long dashes, plain, refined wording.>",
    "<second bullet, different angle, same rules>",
    "<third bullet, different angle, same rules>"
  ],
  "watch_out": "<one short, respectful line naming a concrete thing to gently be aware of, grounded in their answers. Null if none, usually null.>"
}

Rules for the fields:
- headline + 3 highlights REPLACE long paragraphs. Be specific, never generic. If you cannot ground a bullet in real data, drop it (return 2 bullets instead of 3), never pad with filler.
- Every bullet must reference something a reader can point to in the profile. Bad: "you both love padel". Good: "🎾 Both intermediate, both play the backhand side".
- Do NOT restate the same idea across headline and bullets, each says something new.

${summarizeProfile(me, "PERSON A (the viewer)")}
Q&A:
${qaBlock(myQA)}

${summarizeProfile(other, "PERSON B")}
Q&A:
${qaBlock(theirQA)}`;

    let score = 60;
    let blurb = "Not enough signal yet, answer more questions to sharpen this.";
    let reasons: string[] = [];
    let friction: string | null = null;
    type SubScoresShape = { padel?: number; personality?: number; friend?: number; relationship?: number; headline?: string; highlights?: string[]; padel_analysis?: string; personality_analysis?: string };
    let subScores: SubScoresShape | null = null;
    const allowedSubKeys = new Set(["padel", "personality", ...extraSubs]);
    try {
      // Light thinking: the read is short JSON, and full thinking made it take
      // 7–14 seconds instead of about 2–3. Keep this provider key: the
      // camelCase key the SDK suggests is silently ignored by this provider.
      const res = await generateText({ model, prompt, temperature: 0.6, providerOptions: { "lovable-ai-gateway": { reasoningEffort: "low" } } });
      const text = (res.text ?? "").replace(/```json|```/g, "").trim();
      const s = text.indexOf("{"); const e = text.lastIndexOf("}");
      const parsed = JSON.parse(text.slice(s, e + 1)) as { score?: number; blurb?: string; headline?: unknown; highlights?: unknown; reasons?: unknown; friction?: unknown; watch_out?: unknown; sub_scores?: unknown; padel_analysis?: unknown; personality_analysis?: unknown };
      const headline = typeof parsed.headline === "string" ? tidyHeadline(parsed.headline, 220) : "";
      if (headline) blurb = headline;
      else if (typeof parsed.blurb === "string" && parsed.blurb.trim().length > 0) blurb = tidyHeadline(parsed.blurb, 280);
      const highlights: string[] = Array.isArray(parsed.highlights)
        ? (parsed.highlights as unknown[])
            .filter((r): r is string => typeof r === "string")
            .map((r) => tidyHeadline(r, 120))
            .filter((r) => r.length > 0)
            .slice(0, 3)
        : [];
      // Keep legacy `reasons` in sync so anything reading it still has content.
      if (highlights.length > 0) reasons = highlights;
      else if (Array.isArray(parsed.reasons)) {
        reasons = (parsed.reasons as unknown[]).filter((r): r is string => typeof r === "string").map((r) => tidyHeadline(r, 120)).filter((r) => r.length > 0).slice(0, 3);
      }
      const watchRaw = typeof parsed.watch_out === "string" ? parsed.watch_out : typeof parsed.friction === "string" ? parsed.friction : "";
      if (watchRaw.trim().length > 0 && watchRaw.trim().toLowerCase() !== "null") {
        friction = tidyHeadline(watchRaw, 180);
      }
      const cleanSub: Record<string, number> = {};
      if (parsed.sub_scores && typeof parsed.sub_scores === "object") {
        for (const [k, v] of Object.entries(parsed.sub_scores as Record<string, unknown>)) {
          if (allowedSubKeys.has(k) && typeof v === "number") {
            cleanSub[k] = Math.max(0, Math.min(100, Math.round(v)));
          }
        }
      }
      if (Object.keys(cleanSub).length > 0 || headline || highlights.length > 0) {
        subScores = { ...cleanSub, headline, highlights };
      }
      // Derive overall score from sub-scores so header % matches the analyses.
      const parts: number[] = [];
      if (typeof cleanSub.padel === "number") parts.push(cleanSub.padel);
      if (typeof cleanSub.personality === "number") parts.push(cleanSub.personality);
      if (parts.length > 0) {
        score = Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
      } else if (typeof parsed.score === "number") {
        score = Math.max(0, Math.min(100, Math.round(parsed.score)));
      }
    } catch (e) {
      blurb = e instanceof Error && e.message.includes("402")
        ? "AI credits exhausted, top up in Settings to unlock this."
        : blurb;
    }

    const insertRow = { profile_a: a, profile_b: b, score, blurb, reasons, friction, sub_scores: subScores, model_version: versionKey };
    // Only the server saves scores, after computing them; players cannot
    // write their own (the save function is service-role only).
    const { error: saveErr } = await supabaseAdmin.rpc("save_compat_score", {
      _me: me.id,
      _other: other.id,
      _score: score,
      _blurb: blurb,
      _reasons: reasons,
      _friction: friction,
      _sub: subScores,
      _version: versionKey,
    } as never);
    if (saveErr) console.error("[compat] save failed", saveErr.message);
    return { ...insertRow, their_answers: theirAnswersSignal, stale: false, created_at: new Date().toISOString() };
  });


// Thumbs up/down on the AI compatibility take for a specific profile.
export const rateAiCompatibility = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    otherProfileId: z.string().uuid(),
    thumbs: z.union([z.literal(1), z.literal(-1)]),
    reason: z.string().max(60).optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("No profile");
    const { error } = await context.supabase
      .from("compatibility_feedback" as never)
      .upsert(
        { rater_profile_id: myId, subject_profile_id: data.otherProfileId, thumbs: data.thumbs, feedback_reason: data.reason ?? null } as never,
        { onConflict: "rater_profile_id,subject_profile_id" } as never,
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });


export const getMyAiCompatibilityFeedback = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ otherProfileId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) return { thumbs: 0 as 0 | 1 | -1 };
    const { data: row } = await context.supabase
      .from("compatibility_feedback" as never)
      .select("thumbs")
      .eq("rater_profile_id", myId)
      .eq("subject_profile_id", data.otherProfileId)
      .maybeSingle();
    return { thumbs: ((row as { thumbs: number } | null)?.thumbs ?? 0) as 0 | 1 | -1 };
  });

// Post-play match rating (1–5 stars + optional tags/comment).
export const submitMatchRating = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    matchId: z.string().uuid(),
    stars: z.number().int().min(1).max(5),
    tags: z.array(z.string().max(40)).max(8).default([]),
    comment: z.string().max(400).optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) throw new Error("No profile");
    const { data: match } = await context.supabase
      .from("matches" as never).select("profile_a, profile_b").eq("id", data.matchId).maybeSingle();
    const mr = match as { profile_a: string; profile_b: string } | null;
    if (!mr) throw new Error("Match not found");
    if (mr.profile_a !== myId && mr.profile_b !== myId) throw new Error("Not your match");
    const otherId = mr.profile_a === myId ? mr.profile_b : mr.profile_a;
    const { error } = await context.supabase
      .from("match_ratings" as never)
      .upsert(
        {
          match_id: data.matchId,
          rater_profile_id: myId,
          rated_profile_id: otherId,
          stars: data.stars,
          tags: data.tags,
          comment: data.comment ?? null,
        } as never,
        { onConflict: "match_id,rater_profile_id" } as never,
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getMyMatchRating = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ matchId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: me } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const myId = (me as { id: string } | null)?.id;
    if (!myId) return null;
    const { data: row } = await context.supabase
      .from("match_ratings" as never)
      .select("stars, tags, comment, created_at")
      .eq("match_id", data.matchId)
      .eq("rater_profile_id", myId)
      .maybeSingle();
    return (row as { stars: number; tags: string[]; comment: string | null; created_at: string } | null);
  });


export const reportPhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      reportedProfileId: z.string().uuid(),
      reason: z.string().min(3).max(500).default("Inappropriate photo"),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("handle_report" as never, {
      _reported: data.reportedProfileId,
      _reason: data.reason,
      _category: "photo",
    } as never);
    if (error) throw new Error(error.message);
    const distinctCount = ((result as { distinctCount?: number } | null)?.distinctCount) ?? 0;
    return { ok: true, distinctCount };
  });

/**
 * Report a piece of user-generated content (post, comment or message).
 * Stored in the same moderation queue as profile reports so admins see everything
 * in one place, required by App Store guideline 1.2.
 */
export const reportContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      kind: z.enum(["post", "comment", "message"]),
      contentId: z.string().uuid(),
      authorProfileId: z.string().uuid(),
      reason: z.string().trim().min(3).max(500),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const reason = `[${data.kind}:${data.contentId}] ${data.reason}`;
    const { error } = await context.supabase.rpc("handle_report" as never, {
      _reported: data.authorProfileId,
      _reason: reason,
      _category: "content",
    } as never);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// On-court personality cards for a player's profile. Returns only derived
// cards (question id + option); private answers appear only when shared.
export const getPersonalityCards = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ otherProfileId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: meRow } = await context.supabase
      .from("profiles" as never).select("id").eq("user_id", context.userId).maybeSingle();
    const me = meRow as { id: string } | null;
    const empty = { cards: [] as import("./personality-cards").PersonalityCard[], complements: [] as import("./personality-cards").Complement[] };
    if (!me || me.id === data.otherProfileId) return empty;
    const { data: otherRow } = await context.supabase
      .from("profiles" as never).select("id, suspended_at").eq("id", data.otherProfileId).maybeSingle();
    const other = otherRow as { id: string; suspended_at: string | null } | null;
    if (!other || other.suspended_at) return empty;
    const { data: blocks } = await context.supabase.from("blocks")
      .select("id").or(`and(blocker_profile_id.eq.${me.id},blocked_profile_id.eq.${other.id}),and(blocker_profile_id.eq.${other.id},blocked_profile_id.eq.${me.id})`).limit(1);
    if (blocks?.length) return empty;
    const { data: verifiedData } = await context.supabase.rpc("is_verified_pair" as never, { _other: other.id } as never);
    const verified = verifiedData === true;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows } = await supabaseAdmin.from("qa_answers")
      .select("profile_id, question, answer").in("profile_id", [me.id, other.id])
      .order("created_at", { ascending: false }).limit(200);
    const { buildPersonalityCards, buildComplements } = await import("./personality-cards");
    const all = rows ?? [];
    const theirs = all.filter((r) => r.profile_id === other.id);
    const mine = all.filter((r) => r.profile_id === me.id);
    return { cards: buildPersonalityCards(theirs, mine, verified), complements: buildComplements(theirs, mine) };
  });
