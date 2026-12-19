// Smaller, faster player photos. Falls back to the original URL for anything
// that isn't a signed player photo.
export type PhotoWidth = 240 | 480 | 800;

// The signed-in player's viewing pass (src/lib/photo-pass.ts). Without it the
// photo endpoint refuses the request.
let viewerPass: string | null = null;
const listeners = new Set<() => void>();
export function setPhotoPass(pass: string | null) {
  if (pass === viewerPass) return;
  viewerPass = pass;
  // Photos drawn before the pass arrived (slow signal) try again with it.
  if (pass) listeners.forEach((fn) => fn());
}
export const hasPhotoPass = () => !!viewerPass;
const passParam = () => (viewerPass ? `&v=${encodeURIComponent(viewerPass)}` : "");

/** Runs when a pass arrives or the app comes back to the screen, so failed photos get another go. */
export function onPhotoRetry(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export function requestPhotoRetry() { listeners.forEach((fn) => fn()); }

const PROXY = "/api/public/photo?";
export const isProxiedPhoto = (src: unknown): src is string => typeof src === "string" && src.startsWith(PROXY);

export function photoSrc(url: string | null | undefined, w: PhotoWidth): string | undefined {
  if (!url) return undefined;
  if (!url.includes("/storage/v1/object/sign/padel-photos/")) return url;
  return `${PROXY}w=${w}&u=${encodeURIComponent(url)}${passParam()}`;
}

/** The same photo address carrying the newest pass (the page may have built it before one arrived). */
export function withCurrentPass(src: string): string {
  if (!isProxiedPhoto(src)) return src;
  return `${src.replace(/&v=[^&]*/, "")}${passParam()}`;
}

// Retry only through the same privacy-checking endpoint, bypassing a cached
// failed redirect. Never fall back to an unchecked original storage URL.
// `round` starts a fresh pair of retries after the app comes back or a pass arrives.
export function photoRetrySrc(src: string, attempt: number, round = 0): string | undefined {
  if (!isProxiedPhoto(src) || attempt < 1 || attempt > 2) return undefined;
  // Carry the newest pass: the first try may have gone out before one arrived.
  const tag = round > 0 ? `r${round}-${attempt}` : `${attempt}`;
  return `${withCurrentPass(src.replace(/&retry=[^&]*/, ""))}&retry=${tag}`;
}

/** Address for a fresh round after the app wakes or a pass arrives. */
export function photoRoundSrc(src: string, round: number): string {
  return `${withCurrentPass(src.replace(/&retry=[^&]*/, ""))}&retry=r${round}`;
}

const warmed = new Set<string>();
export function prefetchPhoto(url: string | null | undefined, w: PhotoWidth) {
  // Without a pass the request is sure to be refused; wait for one.
  if (!viewerPass) return;
  const src = photoSrc(url, w);
  if (!src || warmed.has(src) || typeof Image === "undefined") return;
  warmed.add(src);
  const img = new Image();
  img.decoding = "async";
  img.src = src;
}
