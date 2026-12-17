// Smaller, faster player photos. Falls back to the original URL for anything
// that isn't a signed player photo.
export type PhotoWidth = 240 | 480 | 800;

// The signed-in player's viewing pass (src/lib/photo-pass.ts). Without it the
// photo endpoint refuses the request.
let viewerPass: string | null = null;
export function setPhotoPass(pass: string | null) { viewerPass = pass; }
const passParam = () => (viewerPass ? `&v=${encodeURIComponent(viewerPass)}` : "");

export function photoSrc(url: string | null | undefined, w: PhotoWidth): string | undefined {
  if (!url) return undefined;
  if (!url.includes("/storage/v1/object/sign/padel-photos/")) return url;
  return `/api/public/photo?w=${w}&u=${encodeURIComponent(url)}${passParam()}`;
}

// Retry only through the same privacy-checking endpoint, bypassing a cached
// failed redirect. Never fall back to an unchecked original storage URL.
export function photoRetrySrc(src: string, attempt: number): string | undefined {
  if (!src.startsWith("/api/public/photo?") || attempt < 1 || attempt > 2) return undefined;
  // Carry the newest pass: the first try may have gone out before one arrived.
  return `${src.replace(/&v=[^&]*/, "")}${passParam()}&retry=${attempt}`;
}

const warmed = new Set<string>();
export function prefetchPhoto(url: string | null | undefined, w: PhotoWidth) {
  const src = photoSrc(url, w);
  if (!src || warmed.has(src) || typeof Image === "undefined") return;
  warmed.add(src);
  const img = new Image();
  img.decoding = "async";
  img.src = src;
}
