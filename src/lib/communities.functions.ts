import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { buildDirectory, communityLogo, communityOf, newCommunityLocation } from "./communities";
import { isCommunityLogoPathForUser } from "./community-logo";

const MAX_LOCATIONS = 15;
const LOGO_LINK_SECONDS = 60 * 60;
const logoPath = z.string().min(40).max(300).regex(/^[a-f0-9-]+\/[a-f0-9-]+\.(?:jpe?g|png|webp)$/);
const locationInput = z.object({ location: z.string().min(3).max(200), logoPath: logoPath.optional() });

/** Directory of every community with live member counts (active real players only). */
export const getCommunityDirectory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: rows, error }, { data: me }, { data: logos, error: logosError }] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("locations")
        .is("suspended_at", null)
        .eq("is_seed", false)
        .not("user_id", "is", null),
      context.supabase.from("profiles").select("locations").eq("user_id", context.userId).maybeSingle(),
      context.supabase.from("community_logos").select("community_key, logo_path").limit(1000),
    ]);
    if (error) throw new Error(error.message);
    if (logosError) throw new Error(logosError.message);

    const uploadedLogos: Record<string, string> = {};
    if (logos?.length) {
      // Rows were read through the player's access; only those registered
      // images receive a temporary private link.
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: signed, error: signError } = await supabaseAdmin.storage
        .from("community-logos")
        .createSignedUrls(logos.map((logo) => logo.logo_path), LOGO_LINK_SECONDS);
      if (signError) throw new Error(signError.message);
      const byPath = new Map((signed ?? []).filter((item) => item.signedUrl).map((item) => [item.path, item.signedUrl]));
      for (const logo of logos) {
        const url = byPath.get(logo.logo_path);
        if (url) uploadedLogos[logo.community_key] = url;
      }
    }
    return buildDirectory((rows ?? []) as Array<{ locations: string[] | null }>, me?.locations ?? [], uploadedLogos);
  });

async function myLocations(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.from("profiles").select("id, locations").eq("user_id", context.userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Create your profile first");
  return data as { id: string; locations: string[] | null };
}

/** Join an existing community, or start a new one (country, city, optional neighbourhood). */
export const joinCommunity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.union([
      locationInput,
      z.object({ country: z.string().max(60), city: z.string().max(60), area: z.string().max(60), logoPath: logoPath.optional() }),
    ]).parse(d),
  )
  .handler(async ({ data, context }) => {
    const raw = "location" in data ? data.location : newCommunityLocation(data.country, data.city, data.area);
    const target = raw ? communityOf(raw) : null;
    if (!raw || !target) throw new Error("Choose a country and a city");
    if (data.logoPath && !isCommunityLogoPathForUser(data.logoPath, context.userId)) throw new Error("Logo must belong to the signed-in player");

    const me = await myLocations(context);
    const current = me.locations ?? [];
    const alreadyMember = current.some((l) => communityOf(l)?.key === target.key);
    if (!alreadyMember) {
      if (current.length >= MAX_LOCATIONS) throw new Error("You already belong to the most communities allowed");
      const { error } = await context.supabase.from("profiles").update({ locations: [...current, raw] }).eq("id", me.id);
      if (error) throw new Error(error.message);
    }

    let logoSaved: boolean | null = null;
    let logoFileUsed: boolean | null = null;
    if (data.logoPath) {
      if (communityLogo(target.key)) {
        logoSaved = false;
        logoFileUsed = false;
      } else {
        const { data: registered, error: logoError } = await context.supabase
          .from("community_logos")
          .upsert({ community_key: target.key, logo_path: data.logoPath, uploaded_by: me.id }, { onConflict: "community_key", ignoreDuplicates: true })
          .select("community_key");
        logoSaved = !logoError;
        logoFileUsed = !logoError && !!registered?.length;
      }
    }
    return { location: raw, alreadyMember, logoSaved, logoFileUsed };
  });

/** Leave a community. Players always keep at least one. */
export const leaveCommunity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ location: z.string().min(3).max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const target = communityOf(data.location);
    if (!target) throw new Error("Unknown community");
    const me = await myLocations(context);
    const current = me.locations ?? [];
    const next = current.filter((l) => communityOf(l)?.key !== target.key);
    if (next.length === current.length) return { ok: true };
    if (next.length === 0) throw new Error("Keep at least one community");
    const { error } = await context.supabase.from("profiles").update({ locations: next }).eq("id", me.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
