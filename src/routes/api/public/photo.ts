import { createFileRoute } from "@tanstack/react-router";
import { THUMB_WIDTHS } from "@/lib/photo-thumbs";
import { readPhotoPass } from "@/lib/photo-pass.server";
import { checkedThumbnail, loadThumbnail, photoCacheKey, photoEdgeCache, PHOTO_DEVICE_CACHE } from "@/lib/photo-delivery.server";

// Resized player photos, for signed-in players only: every request carries the
// viewer's pass (src/lib/photo-pass.server.ts), and players who blocked each
// other never get each other's pictures. The caller must also pass the exact photo address saved on
// a current, eligible player profile; anything else is refused.
//
// The resized picture is returned directly (not as a redirect to a freshly
// signed link) so each photo keeps one stable address. Phones can then keep it
// on the device and show it instantly next time. A new photo always gets a new
// address, so replaced photos never linger.
//
// Each size is made once and kept in the private photo-thumbs store, so later
// visitors get the small picture straight away instead of waiting for the
// original (some are 15 MB+) to be resized again. The privacy check still runs
// on every request, alongside the lookup, before any bytes are returned.
const WIDTHS = new Set<number>(THUMB_WIDTHS);
const PREFIX = "/storage/v1/object/sign/padel-photos/";
const DEVICE_CACHE = PHOTO_DEVICE_CACHE;

export const Route = createFileRoute("/api/public/photo")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const q = new URL(request.url).searchParams;
        const viewerUserId = await readPhotoPass(q.get("v"));
        if (!viewerUserId) return new Response("Sign in required", { status: 401, headers: { "Cache-Control": "no-store" } });
        const w = Number(q.get("w"));
        const raw = q.get("u") ?? "";
        let src: URL;
        try { src = new URL(raw); } catch { return new Response("Bad URL", { status: 400 }); }
        const base = process.env.SUPABASE_URL ?? "";
        // Saved photo links use the project's storage host; some environments
        // reach the same project through a different address, so accept both.
        const ref = process.env.SUPABASE_PROJECT_ID ?? process.env.VITE_SUPABASE_PROJECT_ID ?? "";
        const origins = new Set<string>();
        if (base) origins.add(new URL(base).origin);
        if (ref) origins.add(`https://${ref}.supabase.co`);
        if (!WIDTHS.has(w) || !origins.size || !origins.has(src.origin) || !src.pathname.startsWith(PREFIX)) {
          return new Response("Forbidden", { status: 403 });
        }
        let path: string;
        try { path = decodeURIComponent(src.pathname.slice(PREFIX.length)); }
        catch { return new Response("Bad URL", { status: 400 }); }
        if (path.includes("..") || path.includes("\\") || !src.searchParams.get("token")) return new Response("Forbidden", { status: 403 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        // Only a picture currently saved on an eligible profile may be resized:
        // either the player's own photo or one of their kit items. Withdrawn,
        // replaced or rejected photos never match.
        const eligibleOwner = async (column: "photo_url" | "id", value: string): Promise<string | null> => {
          const { data, error } = await supabaseAdmin.from("profiles")
            .select("id").eq(column, value).is("suspended_at", null).neq("photo_moderation_status", "rejected")
            .limit(1).maybeSingle();
          return !error && data ? data.id : null;
        };
        const ownerOf = async (): Promise<string | null> => {
          const direct = await eligibleOwner("photo_url", raw);
          if (direct) return direct;
          // Kit photos live on their own rows; the item must still belong to an
          // eligible player before its picture can be served.
          const { data: item, error: gearError } = await supabaseAdmin.from("profile_gear")
            .select("profile_id").eq("image_url", raw).limit(1).maybeSingle();
          return !gearError && item?.profile_id ? eligibleOwner("id", item.profile_id) : null;
        };
        const isAllowed = async () => {
          const [ownerId, viewer] = await Promise.all([
            ownerOf(),
            supabaseAdmin.from("profiles").select("id, suspended_at").eq("user_id", viewerUserId).limit(1).maybeSingle(),
          ]);
          if (!ownerId || viewer.error) return false;
          // A player still setting up their profile has no blocks yet.
          if (!viewer.data) return true;
          if (viewer.data.suspended_at) return false;
          if (viewer.data.id === ownerId) return true;
          const { data: blocked, error: blockError } = await supabaseAdmin.from("blocks").select("id")
            .or(`and(blocker_profile_id.eq.${viewer.data.id},blocked_profile_id.eq.${ownerId}),and(blocker_profile_id.eq.${ownerId},blocked_profile_id.eq.${viewer.data.id})`)
            .limit(1);
          return !blockError && !blocked?.length;
        };
        const key = await photoCacheKey(new URL(request.url).origin, raw, w);
        const thumbnail = await checkedThumbnail(isAllowed, () => loadThumbnail(path, w).catch(() => null), key, photoEdgeCache(), request, q.has("retry"));
        if (thumbnail) return thumbnail;
        // If resizing is unavailable, serve the original through a fresh
        // server-signed link, never by replaying the caller's saved link.
        const { data: plain } = await supabaseAdmin.storage.from("padel-photos").createSignedUrl(path, 60 * 10);
        const upstream = plain?.signedUrl ? await fetch(plain.signedUrl) : null;
        if (!upstream?.ok || !upstream.body) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
        const headers = new Headers({
          "Content-Type": upstream.headers.get("content-type") ?? "image/jpeg",
          "Cache-Control": DEVICE_CACHE,
        });
        const len = upstream.headers.get("content-length");
        if (len) headers.set("Content-Length", len);
        return new Response(upstream.body, { status: 200, headers });
      },
    },
  },
});
