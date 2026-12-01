import { THUMB_BUCKET, THUMB_WIDTHS, thumbKey } from "./photo-thumbs";

export const PHOTO_DEVICE_CACHE = "private, max-age=604800";
type EdgeCache = Pick<Cache, "match" | "put">;
type BackgroundRequest = Request & { waitUntil?: (task: Promise<unknown>) => void };

export function photoEdgeCache(): EdgeCache | undefined {
  return (globalThis as unknown as { caches?: { default?: EdgeCache } }).caches?.default;
}

// Never expose the cache key as a public route, or cache the eligibility result.
export async function photoCacheKey(origin: string, photoUrl: string, width: number): Promise<Request> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(photoUrl));
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return new Request(`${origin}/__private-photo-cache/v1/${hash}/${width}`);
}

/** Even a warm edge copy must pass today's eligibility check before being read. */
export async function checkedThumbnail(
  allowed: () => Promise<boolean>,
  load: () => Promise<Blob | null>,
  key: Request,
  cache?: EdgeCache,
  request?: BackgroundRequest,
  bypass = false,
): Promise<Response | null> {
  if (!await allowed()) return new Response("Photo unavailable", { status: 404, headers: { "Cache-Control": "no-store" } });
  const kept = !bypass ? await cache?.match(key).catch(() => undefined) : undefined;
  if (kept) {
    const headers = new Headers(kept.headers);
    headers.set("Cache-Control", PHOTO_DEVICE_CACHE);
    return new Response(kept.body, { headers });
  }
  const blob = await load();
  if (!blob) return null;
  const response = new Response(blob, { headers: { "Content-Type": blob.type || "image/jpeg", "Cache-Control": PHOTO_DEVICE_CACHE } });
  if (cache) {
    const copy = response.clone();
    copy.headers.set("Cache-Control", "public, max-age=604800");
    const task = cache.put(key, copy).catch(() => undefined);
    if (request?.waitUntil) request.waitUntil(task);
    else await task;
  }
  return response;
}

export async function loadThumbnail(path: string, width: number): Promise<Blob | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const thumbs = supabaseAdmin.storage.from(THUMB_BUCKET);
  const key = thumbKey(path, width);
  const { data: kept } = await thumbs.download(key);
  if (kept) return kept;
  const { data } = await supabaseAdmin.storage.from("padel-photos").createSignedUrl(path, 600, {
    transform: { width, height: Math.round(width * 4 / 3), resize: "cover", quality: 72 },
  });
  if (!data?.signedUrl) return null;
  const resized = await fetch(data.signedUrl, { headers: { Accept: "image/webp,image/*" }, signal: AbortSignal.timeout(20000) });
  if (!resized.ok || !resized.headers.get("content-type")?.startsWith("image/")) return null;
  const blob = await resized.blob();
  await thumbs.upload(key, blob, { contentType: blob.type, upsert: true, cacheControl: "604800" }).catch(() => undefined);
  return blob;
}

/** Start only after the saved photo is eligible; bound work to the three sizes. */
export function schedulePhotoThumbnails(request: BackgroundRequest, url: string, ownerId: string) {
  const task = Promise.resolve().then(async () => {
    const base = process.env['SUPABASE_URL'];
    if (!base) return;
    const source = new URL(url);
    const prefix = "/storage/v1/object/sign/padel-photos/";
    if (source.origin !== new URL(base).origin || !source.pathname.startsWith(prefix)) return;
    const path = decodeURIComponent(source.pathname.slice(prefix.length));
    if (!path.startsWith(`${ownerId}/`) || path.includes("..") || path.includes("\\")) return;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const eligible = async () => {
      const { data, error } = await supabaseAdmin.from("profiles").select("id")
        .eq("user_id", ownerId).eq("photo_url", url).is("suspended_at", null)
        .neq("photo_moderation_status", "rejected").maybeSingle();
      return !error && !!data;
    };
    if (!await eligible()) return;
    const cache = photoEdgeCache();
    for (const width of THUMB_WIDTHS) {
      const key = await photoCacheKey(new URL(request.url).origin, url, width);
      await checkedThumbnail(eligible, () => loadThumbnail(path, width), key, cache).catch(() => undefined);
    }
    // A replace/delete may have raced generation: remove its unused stored copies.
    if (!await eligible()) await supabaseAdmin.storage.from(THUMB_BUCKET).remove(THUMB_WIDTHS.map((w) => thumbKey(path, w)));
  }).catch(() => undefined); // On-demand generation remains the retry path.
  if (request.waitUntil) request.waitUntil(task);
  else void task;
}