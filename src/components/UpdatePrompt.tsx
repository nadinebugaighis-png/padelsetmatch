import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

const COPY = {
  en: { title: "New version available", desc: "Reload to get the latest updates.", reload: "Reload" },
  es: { title: "Nueva versión disponible", desc: "Recarga para obtener las últimas novedades.", reload: "Recargar" },
  fr: { title: "Nouvelle version disponible", desc: "Recharge pour obtenir les dernières mises à jour.", reload: "Recharger" },
} as const;

/**
 * Polls the app shell (`/`) periodically and compares a fingerprint of the
 * returned HTML (hashed asset URLs change on every deploy). When a new build
 * is detected, shows a persistent toast with a Reload action so users on
 * installed PWAs / long-open tabs can jump to the latest version.
 */
async function fetchBuildId(): Promise<string | null> {
  try {
    const res = await fetch("/", { cache: "no-store", credentials: "same-origin" });
    if (!res.ok) return null;
    const html = await res.text();
    // Hashed asset URLs (e.g. /_build/assets/index-ABC123.js) change per build.
    const matches = html.match(/["'\(](?:\/[^"'\)\s]*?)-[A-Za-z0-9_]{6,}\.(?:js|css)["'\)]/g);
    if (matches && matches.length) return matches.sort().join("|");
    // Fallback: raw length + first 200 chars.
    return `${html.length}:${html.slice(0, 200)}`;
  } catch {
    return null;
  }
}

export function UpdatePrompt() {
  const { lang } = useI18n();
  const copy = COPY[lang as keyof typeof COPY] ?? COPY.en;
  const baselineRef = useRef<string | null>(null);
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const host = location.hostname;
    const isPreview =
      /^(?:id-preview|preview)--/.test(host) ||
      host.endsWith(".lovableproject.com") ||
      host.endsWith(".lovableproject-dev.com") ||
      host === "localhost" ||
      host === "127.0.0.1";
    if (isPreview) return;

    let cancelled = false;

    // An app left in the background keeps running the old version, which the
    // server may no longer serve fully (photos were refused). After a long
    // pause, with nothing open or being typed, load the new version quietly.
    let hiddenAt: number | null = null;
    const reload = () => {
      if ("caches" in window) {
        caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).finally(() => location.reload());
      } else {
        location.reload();
      }
    };
    const canReloadQuietly = (id: string) => {
      const active = document.activeElement;
      const typing = active instanceof HTMLElement && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName));
      if (typing || document.querySelector('[role="dialog"]')) return false;
      try {
        // Once per version, so a failed reload can never loop.
        if (sessionStorage.getItem("psm.auto-reload") === id) return false;
        sessionStorage.setItem("psm.auto-reload", id);
        return true;
      } catch { return false; }
    };

    const check = async (afterLongPause = false) => {
      if (cancelled || notifiedRef.current || document.hidden) return;
      const id = await fetchBuildId();
      if (!id) return;
      if (baselineRef.current === null) {
        baselineRef.current = id;
        return;
      }
      if (id !== baselineRef.current) {
        notifiedRef.current = true;
        if (afterLongPause && canReloadQuietly(id)) { reload(); return; }
        toast.message(copy.title, {
          description: copy.desc,
          duration: Infinity,
          action: {
            label: copy.reload,
            onClick: reload,
          },
        });
      }
    };

    // Establish baseline soon after mount, then poll.
    const boot = setTimeout(() => { void check(); }, 3000);
    const interval = setInterval(() => { void check(); }, 60_000);
    const onVis = () => {
      if (document.hidden) { hiddenAt ??= Date.now(); return; }
      const away = hiddenAt === null ? 0 : Date.now() - hiddenAt;
      hiddenAt = null;
      void check(away >= 5 * 60_000);
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);

    return () => {
      cancelled = true;
      clearTimeout(boot);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onVis);
    };
  }, [copy]);

  return null;
}
