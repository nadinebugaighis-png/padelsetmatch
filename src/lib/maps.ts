import { isNative, openExternal } from "@/lib/native";

export type MapPlace = { query: string; placeId?: string | null };

/** Every way to open one place: the website link plus each maps app's own link. */
export function mapLinks(place: MapPlace) {
  const q = encodeURIComponent(place.query.trim());
  return {
    web: `https://www.google.com/maps/search/?api=1&query=${q}${place.placeId ? `&query_place_id=${encodeURIComponent(place.placeId)}` : ""}`,
    googleApp: `comgooglemaps://?q=${q}`,
    appleApp: `maps://?q=${q}`,
    appleWeb: `https://maps.apple.com/?q=${q}`,
    androidApp: `geo:0,0?q=${q}`,
  };
}

export type MapTarget = "google-app" | "apple-web" | "android-app" | "web";

/** Which link goes first: the phone's maps app where one can be launched without Google's web page. */
export function mapTarget(env: { native: boolean; userAgent: string }): MapTarget {
  const ios = /iPhone|iPad|iPod/i.test(env.userAgent);
  const android = /Android/i.test(env.userAgent);
  if (env.native && ios) return "google-app";
  if (ios) return "apple-web";
  if (env.native && android) return "android-app";
  return "web";
}

/** Run `fallback` only if the app never left the screen, meaning no maps app took over. */
function unlessAppOpened(fallback: () => void, waitMs = 1500) {
  let left = false;
  const mark = () => {
    if (document.visibilityState === "hidden") left = true;
  };
  const markLeft = () => {
    left = true;
  };
  document.addEventListener("visibilitychange", mark);
  window.addEventListener("pagehide", markLeft);
  window.addEventListener("blur", markLeft);
  window.setTimeout(() => {
    document.removeEventListener("visibilitychange", mark);
    window.removeEventListener("pagehide", markLeft);
    window.removeEventListener("blur", markLeft);
    if (!left && document.visibilityState === "visible") fallback();
  }, waitMs);
}

/**
 * Open a place in the phone's maps app. Returns false when the plain website
 * link should be followed instead (desktop, Android browsers), so callers keep
 * their normal <a href>.
 */
export function openInMaps(place: MapPlace): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const links = mapLinks(place);
  const target = mapTarget({ native: isNative(), userAgent: navigator.userAgent });
  if (target === "google-app") {
    // Google Maps if installed, otherwise Apple Maps, which every iPhone has.
    window.location.href = links.googleApp;
    unlessAppOpened(() => {
      window.location.href = links.appleApp;
    });
    return true;
  }
  if (target === "apple-web") {
    window.location.href = links.appleWeb;
    return true;
  }
  if (target === "android-app") {
    window.location.href = links.androidApp;
    unlessAppOpened(() => void openExternal(links.web));
    return true;
  }
  return false;
}
