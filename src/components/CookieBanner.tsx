import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { hasSeen, markSeen } from "@/lib/seen-once";
import { useTr } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";

const KEY = "pm-cookie-ack-v1";

// Hide an acknowledged notice before hydration, while still server-rendering it
// for a first-time visitor so it does not become a late largest paint.
export function cookieNoticeVisibilityScript(): string {
  return `try { if (window.localStorage.getItem(${JSON.stringify(KEY)})) document.documentElement.classList.add("cookie-notice-seen"); } catch {}`;
}

// Bottom-anchored bars (the tab bar, the questionnaire's save bar, the quick-actions
// button) live below this notice. Lifting the notice above them keeps every control
// tappable instead of swallowing taps behind "Got it".
const BOTTOM_UI = "[data-bottom-ui]";

function measureLift(): number {
  const vh = window.innerHeight;
  let top = vh;
  for (const el of document.querySelectorAll(BOTTOM_UI)) {
    const r = el.getBoundingClientRect();
    if (r.height <= 0 || r.width <= 0) continue;
    // Ignore elements parked off-screen or docked far above the bottom edge.
    if (r.bottom < vh - 260) continue;
    top = Math.min(top, r.top);
  }
  return Math.max(0, vh - top + 12);
}

export function CookieBanner() {
  // SSR and the first client render match. The head script hides an already
  // acknowledged notice before paint; the effect below covers account sync.
  const [show, setShow] = useState(true);
  const [lift, setLift] = useState(0);
  // Wait while a pop-up (like the first-visit guide) is open, so the two never stack.
  const [dialogOpen, setDialogOpen] = useState(false);
  const tr = useTr();

  useEffect(() => {
    if (typeof window === "undefined") return;
    let alive = true;
    // Signed-in players are never shown this notice: it is for first-time visitors only.
    void (async () => {
      const { data } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      if (data.session) {
        if (alive) setShow(false);
        void markSeen(KEY);
        return;
      }
      const seen = await hasSeen(KEY);
      if (alive) setShow(!seen);
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) return;
      setShow(false);
      // Deferred: auth calls inside this callback can stall the session.
      setTimeout(() => { void markSeen(KEY); }, 0);
    });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let frame = 0;
    const measure = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setLift(measureLift());
        setDialogOpen(!!document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]'));
      });
    };
    measure();
    // Bars mount after data arrives, so re-measure whenever the tree changes.
    const observer = new MutationObserver(measure);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    window.addEventListener("resize", measure);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [show]);

  if (!show || dialogOpen) return null;

  const accept = () => {
    void markSeen(KEY);
    setShow(false);
  };

  return (
    <div
      data-cookie-notice
      className="fixed left-3 right-3 z-[60] max-w-xl mx-auto rounded-2xl border border-[var(--ink)]/16 bg-[var(--paper)]/95 backdrop-blur p-4 shadow-2xl"
      style={{ bottom: lift ? `${lift}px` : "12px" }}
    >
      <p className="text-xs text-[var(--ink)]/90">
        {tr(
          "We use essential cookies and browser storage for sign-in and preferences, plus visitor statistics and app diagnostics. See Privacy for details. No advertising cookies.",
          "Usamos cookies esenciales y almacenamiento para tu sesión y preferencias, además de estadísticas de visitas y diagnósticos. Consulta Privacidad. Sin cookies publicitarias.",
        )}{" "}
        <Link to="/privacy" className="underline text-[var(--plum)]">{tr("Privacy", "Privacidad", "Confidentialité")}</Link> · <Link to="/terms" className="underline text-[var(--plum)]">{tr("Terms", "Términos", "Conditions")}</Link>
      </p>
      <div className="mt-2 flex justify-end">
        <button onClick={accept} className="chip-ink bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]">{tr("Got it", "Entendido", "Compris")}</button>
      </div>
    </div>
  );
}
