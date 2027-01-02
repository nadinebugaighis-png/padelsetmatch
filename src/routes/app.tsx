import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { getCommunityDirectory } from "@/lib/communities.functions";
import { readCommunityView } from "@/lib/community-view";
import { useServerFn } from "@tanstack/react-start";
import { ensurePhotoPass } from "@/lib/photo-pass";
import { getMyMatches, getMyProfile, getDiscoverFeed } from "@/lib/app.functions";
import { getIsAdmin } from "@/lib/admin.functions";
import { listMyPendingInvites, listOpenEvents } from "@/lib/match-events.functions";
import { getConnectLatest, markConnectSeen, listConnectPosts } from "@/lib/connect.functions";
import { Home, MessageCircle, User, Mail, X, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PlayMenuIcon } from "@/components/PlayMenuIcon";
import { BrandMark } from "@/components/BrandMark";
import { useT, useTr } from "@/lib/i18n";
import { SettingsMenu } from "@/components/SettingsMenu";
import { NotificationBell } from "@/components/NotificationBell";
import { NotificationOptInPrompt } from "@/components/NotificationOptInPrompt";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { Button } from "@/components/ui/button";
import { SessionLoading } from "@/components/SessionLoading";
import { QuickActions } from "@/components/QuickActions";

/** Never let a stalled session check leave the app on a blank screen. */
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("Session check timed out")), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

const HAS_PROFILE_HINT = "psm.has-profile";
// A profile started at entry is reused by the shell instead of being asked for twice.
const PROFILE_FRESH_MS = 15_000;

/** The Home list a device last showed, so every caller asks for the same one. */
function homeFeedRequest() {
  let world = false;
  try { world = localStorage.getItem("world-mode") === "true"; } catch { /* ignore */ }
  const view = readCommunityView();
  return { key: ["discover", world, view] as const, input: { world, ...(view ? { visit: view } : {}) } };
}

/** Starts the first screen's data while the app shell is still loading. */
function warmEntry(qc: QueryClient, path: string) {
  // Every screen in the app needs the player's profile, whichever one opens first
  // (Home, a shared match link, a notification). Later tab changes reuse it.
  if (qc.getQueryData(["my-profile"]) === undefined) {
    void qc.prefetchQuery({ queryKey: ["my-profile"], queryFn: () => getMyProfile(), staleTime: PROFILE_FRESH_MS }).catch(() => {});
  }
  if (!/^\/app(\/grid|\/choose-location)?\/?$/.test(path)) return;
  let member = false;
  try { member = localStorage.getItem(HAS_PROFILE_HINT) === "1"; } catch { /* ignore */ }
  if (member) {
    const feed = homeFeedRequest();
    void qc.prefetchQuery({ queryKey: feed.key, queryFn: () => getDiscoverFeed({ data: feed.input }), staleTime: 60_000 }).catch(() => {});
  } else {
    // New players land on "Where do you play?", so have its list ready.
    void qc.prefetchQuery({ queryKey: ["community-directory"], queryFn: () => getCommunityDirectory(), staleTime: 60_000 }).catch(() => {});
  }
}

export const Route = createFileRoute("/app")({
  head: () => ({ meta: [{ title: "Padel community hub \u00b7 PadelSetMatch" }, { name: "description", content: "Find players, matches and community conversations." }, { property: "og:title", content: "Padel community hub \u00b7 PadelSetMatch" }, { property: "og:description", content: "Find players, matches and community conversations." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  ssr: false,
  beforeLoad: async ({ context, location }) => {
    // Read the stored session first, it lives on the device and works offline.
    const { data: sessionData, error: sessionError } = await withTimeout(supabase.auth.getSession(), 8000);
    if (sessionError || !sessionData.session) {
      throw redirect({ to: "/auth", search: { redirect: undefined, join: undefined } });
    }
    // The saved session is enough to open the app: every server call checks
    // it again, so a second round trip here only delayed the first screen.
    // Nothing below is awaited, so Home starts loading while the screen draws.
    const user = sessionData.session.user;
    void ensurePhotoPass(user.id);
    warmEntry(context.queryClient, location.pathname);
    return { user };
  },
  pendingComponent: SessionLoading,
  pendingMs: 300,
  component: AuthShell,
  errorComponent: ({ error, reset }) => {
    // eslint-disable-next-line no-console
    console.error("[/app errorComponent]", error);
    return <AppErrorFallback error={error} reset={reset} />;
  },
  notFoundComponent: () => <AppNotFoundFallback />,
});

async function hardResetAndReload() {
  try {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    }
    if (typeof caches !== "undefined") {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
    }
  } catch { /* ignore */ }
  if (typeof window !== "undefined") window.location.href = "/";
}

function AppErrorFallback({ error, reset }: { error: unknown; reset: () => void }) {
  const t = useT();
  const tr = useTr();
  const [showDetails, setShowDetails] = useState(false);
  useEffect(() => {
    reportLovableError(error, { boundary: "app_route_error_component" });
  }, [error]);
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  const stack = error instanceof Error && error.stack ? error.stack : "";
  return (
    <div className="min-h-screen flex items-center justify-center px-6 text-center programme-page">
      <div className="max-w-sm w-full">
        <h1 className="text-serif text-3xl tracking-tight text-[var(--ink)]">{t("shell.err.title")}</h1>
        <p className="mt-3 text-sm text-[var(--ink)]/80">{t("shell.err.body")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => { reset(); window.location.reload(); }}
            className="rounded-full bg-[var(--ink)] text-[var(--paper)] text-[11px] uppercase tracking-widest font-bold px-4 py-2"
          >
            {t("shell.err.retry")}
          </button>
          <button
            onClick={hardResetAndReload}
            className="rounded-full border border-[var(--ink)]/30 text-[var(--ink)] text-[11px] uppercase tracking-widest font-bold px-4 py-2"
          >
            {tr("Fix & reload", "Reparar y recargar", "Réparer et recharger")}
          </button>
          <Link
            to="/auth"
            search={{ redirect: undefined, join: undefined }}
            className="rounded-full border border-[var(--ink)]/30 text-[var(--ink)] text-[11px] uppercase tracking-widest font-bold px-4 py-2"
          >
            {t("shell.err.signin")}
          </Link>
        </div>
        <button
          onClick={() => setShowDetails((s) => !s)}
          className="mt-6 text-[10px] uppercase tracking-widest text-[var(--ink)]/70 hover:text-[var(--ink)]/80"
        >
          {showDetails ? tr("Hide details", "Ocultar detalles", "Masquer les détails") : tr("Show details", "Ver detalles", "Voir les détails")}
        </button>
        {showDetails && (
          <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md bg-[var(--ink)]/5 p-3 text-left text-[10px] leading-snug text-[var(--ink)]/80">
{message}
{stack ? "\n\n" + stack : ""}
          </pre>
        )}
      </div>
    </div>
  );
}

function AppNotFoundFallback() {
  const t = useT();
  return <div className="min-h-screen flex items-center justify-center text-[var(--ink)]/80">{t("shell.notFound")}</div>;
}


function AuthShell() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const t = useT();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigating = useRouterState({ select: (s) => s.status === "pending" || s.isLoading });
  const getProfile = useServerFn(getMyProfile);
  const getMatches = useServerFn(getMyMatches);
  const checkAdmin = useServerFn(getIsAdmin);
  const getInvites = useServerFn(listMyPendingInvites);
  const getConnect = useServerFn(getConnectLatest);
  const tr = useTr();

  const safe = async <T,>(fn: () => Promise<T>): Promise<T | null> => {
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return null;
      return await fn();
    } catch {
      return null;
    }
  };
  const profileQ = useQuery({ queryKey: ["my-profile"], queryFn: () => getProfile(), retry: 2, staleTime: PROFILE_FRESH_MS });
  const matchesQ = useQuery({ queryKey: ["my-matches"], queryFn: () => safe(() => getMatches()), enabled: !!profileQ.data, retry: false });
  const adminQ = useQuery({
    queryKey: ["is-admin"],
    queryFn: () => safe(() => checkAdmin()),
    retry: false,
  });
  const invitesQ = useQuery({
    queryKey: ["my-pending-invites"],
    queryFn: () => safe(() => getInvites()),
    enabled: !!profileQ.data,
    retry: false,
    refetchOnWindowFocus: true,
  });
  const connectQ = useQuery({
    queryKey: ["connect-latest"],
    queryFn: () => safe(() => getConnect()),
    enabled: !!profileQ.data,
    retry: false,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
  const connectLatest = connectQ.data?.latest ?? null;
  const connectSeen = connectQ.data?.seenAt ?? null;
  const onConnect = path.startsWith("/app/connect");
  const markSeen = useServerFn(markConnectSeen);
  const markedRef = useRef<string>("");
  useEffect(() => {
    if (!onConnect) return;
    const key = connectLatest ?? "none";
    if (markedRef.current === key) return;
    markedRef.current = key;
    void markSeen()
      .then(() => qc.invalidateQueries({ queryKey: ["connect-latest"] }))
      .catch(() => { /* ignore */ });
  }, [onConnect, connectLatest, markSeen, qc]);
  const connectHasNew = (() => {
    if (onConnect) return false;
    if (!connectLatest) return false;
    const latestMs = Date.parse(connectLatest);
    if (Number.isNaN(latestMs)) return false;
    if (!connectSeen) return false;
    const seenMs = Date.parse(connectSeen);
    if (Number.isNaN(seenMs)) return false;
    return latestMs > seenMs;
  })();


  const rawInvites = (invitesQ.data?.invites ?? []) as Array<{
    id: string;
    event: { id: string; starts_at: string; club_name: string | null; city: string | null; status: string; host: { first_name: string | null } | null } | null;
  }>;
  const invites = rawInvites.filter((i) => i.event && new Date(i.event.starts_at).getTime() > Date.now() && i.event.status !== "cancelled");

  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const dismissedLoaded = useRef(false);
  useEffect(() => {
    try { setDismissedIds(JSON.parse(localStorage.getItem("invite-banner-dismissed") ?? "[]")); } catch { /* ignore */ }
    dismissedLoaded.current = true;
  }, []);
  const visibleInvites = invites.filter((i) => !dismissedIds.includes(i.id));

  useEffect(() => {
    if (!dismissedLoaded.current) return;
    try { localStorage.setItem("invite-banner-dismissed", JSON.stringify(dismissedIds)); } catch { /* ignore */ }
  }, [dismissedIds]);



  // ---- Instant tab switching: warm the next tab's data on touch/hover ----
  const discoverFn = useServerFn(getDiscoverFeed);
  const openEventsFn = useServerFn(listOpenEvents);
  const connectPostsFn = useServerFn(listConnectPosts);

  const prefetchTab = (to: string) => {
    const warm = (key: unknown[], fn: () => Promise<unknown>) =>
      void qc.prefetchQuery({ queryKey: key, queryFn: () => safe(fn), staleTime: 60_000 }).catch(() => {});
    if (to === "/app/grid") {
      const feed = homeFeedRequest();
      warm([...feed.key], () => discoverFn({ data: feed.input }));
    } else if (to === "/app/events") {
      warm(["open-events", true], () => openEventsFn({ data: { city: null, needs: null, myLocations: true } }));
    } else if (to === "/app/connect") {
      warm(["connect-posts", { city: "", cat: null }], () => connectPostsFn({ data: { city: null, category: null } }));
    } else if (to === "/app/profile") {
      warm(["my-matches"], () => getMatches());
    }
  };

  const onSignOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    try { localStorage.removeItem(HAS_PROFILE_HINT); } catch { /* ignore */ }
    await supabase.auth.signOut({ scope: "local" });
    navigate({ to: "/auth", search: { redirect: undefined, join: undefined }, replace: true });
  };

  const hasProfile = !!profileQ.data;
  // Remember on this device whether a player profile exists, so the next open
  // can start the right first screen straight away.
  useEffect(() => {
    if (!profileQ.isSuccess) return;
    try {
      if (profileQ.data) localStorage.setItem(HAS_PROFILE_HINT, "1");
      else localStorage.removeItem(HAS_PROFILE_HINT);
    } catch { /* ignore */ }
  }, [profileQ.isSuccess, profileQ.data]);
  const onOnboarding = path.startsWith("/app/onboarding") || path.startsWith("/app/choose-location");
  const isAdmin = adminQ.data === true;
  // The + menu shows on the main tabs only, never over forms or chats. Play has its own Start match button, so it skips the menu.
  const cleanPath = path.replace(/\/+$/, "");
  const showQuickActions = ["/app/grid", "/app/competitions", "/app/connect", "/app/profile"].includes(cleanPath);
  // Private chats size themselves to the screen, so top strips would push the message box behind the bottom bar.
  const inChat = /^\/app\/matches\/[^/]+$/.test(cleanPath);

  // In the iPhone app the page scrolls inside this frame instead of the whole window,
  // so the top and bottom bars never bounce and nothing slides behind the clock.
  useEffect(() => {
    const cap = (window as unknown as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
    if (cap?.getPlatform?.() !== "ios") return;
    const root = document.documentElement;
    root.classList.add("native-shell");
    // The top bar is pinned outside the scrolling frame, so the frame reserves its exact height.
    const bar = document.getElementById("app-top-bar");
    const ro = bar ? new ResizeObserver(() => root.style.setProperty("--shell-top", `${bar.offsetHeight}px`)) : null;
    if (bar && ro) ro.observe(bar);
    return () => {
      ro?.disconnect();
      root.classList.remove("native-shell");
      root.style.removeProperty("--shell-top");
    };
  }, []);

  return (
    <div id="app-scroll" data-scroll-restoration-id="app-scroll" className="app-shell min-h-screen pb-28 lg:pb-0 programme-page">
      {/* Thin top progress bar so tab switches never blank the shell */}
      <div
        aria-hidden
        className="fixed top-0 left-0 right-0 z-[60] h-[2px] pointer-events-none"
        style={{ opacity: navigating ? 1 : 0, transition: "opacity 200ms ease" }}
      >
        <div className="h-full w-full origin-left bg-[var(--ink)]" style={{ animation: navigating ? "nav-progress 900ms ease-out infinite" : "none" }} />
      </div>
      <div id="app-top-bar" className="sticky top-0 z-40 bg-[var(--paper)]/95 backdrop-blur">
        <header className="px-5 sm:px-8 lg:px-12 py-4 sm:py-5 flex items-center justify-between border-b border-[var(--ink)]/16 gap-3 max-w-7xl mx-auto w-full">
          <BrandMark size="sm" />
          {hasProfile && !onOnboarding && (
            <nav className="hidden lg:flex items-center gap-1 mx-4 flex-1 justify-center">
              <DesktopTab to="/app/grid" onPrefetch={() => prefetchTab("/app/grid")} label={t("shell.tab.grid")} icon={<Home className="w-4 h-4" strokeWidth={2.25} />} active={path.startsWith("/app/grid")} />
              <DesktopTab to="/app/events" onPrefetch={() => prefetchTab("/app/events")} label={t("shell.tab.play")} icon={<PlayMenuIcon className="w-4 h-4" />} active={path.startsWith("/app/events") || path.startsWith("/app/competitions")} />
              <DesktopTab to="/app/connect" onPrefetch={() => prefetchTab("/app/connect")} label={t("shell.tab.connect")} icon={<Users className="w-4 h-4" strokeWidth={2.25} />} active={path.startsWith("/app/connect")} dot={connectHasNew} />
              <DesktopTab to="/app/profile" onPrefetch={() => prefetchTab("/app/profile")} label={t("shell.tab.me")} icon={<User className="w-4 h-4" strokeWidth={2.25} />} active={path.startsWith("/app/profile")} badge={matchesQ.data?.reduce((n, m) => n + (m.unread ?? 0), 0) ?? 0} />
            </nav>
          )}
          <div className="flex items-center gap-2.5 shrink-0">
            {isAdmin && (
              <Link to="/app/admin" className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink)] hover:opacity-80">
                {t("shell.admin")}
              </Link>
            )}
            <div className="flex items-center rounded-full border border-[var(--ink)]/18 bg-[var(--ink)]/[0.03] px-1 py-0.5">
              {hasProfile && <NotificationBell />}
              <SettingsMenu onSignOut={() => { void onSignOut(); }} />
            </div>
          </div>
        </header>
      </div>


      {hasProfile && !onOnboarding && !inChat && visibleInvites.length > 0 && (
        <div className="border-b border-[var(--ink)]/16 bg-[var(--paper-2)]">
          <div className="max-w-md sm:max-w-2xl lg:max-w-4xl xl:max-w-5xl mx-auto px-5 py-3 space-y-2">
            {visibleInvites.slice(0, 3).map((inv) => {
              const ev = inv.event!;
              const when = new Date(ev.starts_at).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
              const host = ev.host?.first_name ?? tr("Someone", "Alguien", "Quelqu'un");
              const where = ev.club_name ?? ev.city ?? "";
              return (
                <div key={inv.id} className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-[var(--ink)] shrink-0" />
                  <Link
                    to="/app/events/$eventId"
                    params={{ eventId: ev.id }}
                    className="flex-1 min-w-0 text-sm text-[var(--ink)] hover:opacity-80"
                  >
                    <span className="font-semibold text-[var(--ink)]">{tr("You're invited", "Te han invitado", "Tu es invité·e")}</span>{" "}
                    <span className="text-[var(--ink)]/88">
                      {tr(
                        `by ${host} · ${when}${where ? " · " + where : ""} · tap to view`,
                        `por ${host} · ${when}${where ? " · " + where : ""} · toca para ver`,
                        `par ${host} · ${when}${where ? " · " + where : ""} · appuie pour voir`,
                      )}
                    </span>
                  </Link>
                  <button
                    onClick={() => setDismissedIds((d) => [...d, inv.id])}
                    aria-label={tr("Dismiss", "Descartar", "Fermer")}
                    className="text-[var(--ink)]/76 hover:text-[var(--ink)] shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {profileQ.isError ? <div className="px-5 py-8 text-center space-y-3">
        <p>{tr("Could not load your profile. Please retry.", "No se pudo cargar tu perfil. Reintenta.", "Impossible de charger ton profil. Réessaie.")}</p>
        <Button onClick={() => void profileQ.refetch()}>{tr("Try again", "Reintentar", "Réessayer")}</Button>
        <Link to="/support" className="block underline">{tr("Support", "Ayuda", "Assistance")}</Link>
      </div> : <Outlet />}

      {!onOnboarding && profileQ.data?.id && <NotificationOptInPrompt profileId={profileQ.data.id} />}

      {hasProfile && !onOnboarding && showQuickActions && <QuickActions />}

      {hasProfile && !onOnboarding && (
        <nav
          data-bottom-ui
          className="fixed inset-x-0 bottom-0 z-40 lg:hidden px-3 pointer-events-none"
          style={{
            paddingBottom: "max(env(safe-area-inset-bottom, 0px), 10px)",
            transform: "translateZ(0)",
            WebkitTransform: "translateZ(0)",
          }}
        >
          <div className="programme-nav pointer-events-auto max-w-md sm:max-w-lg mx-auto grid px-2" style={{ gridTemplateColumns: `repeat(4, minmax(0, 1fr))` }}>
            <NavTab to="/app/grid" onPrefetch={() => prefetchTab("/app/grid")} label={t("shell.tab.grid")} icon={<Home className="w-[24px] h-[24px]" strokeWidth={2} />} active={path.startsWith("/app/grid")} />
            <NavTab to="/app/events" onPrefetch={() => prefetchTab("/app/events")} label={t("shell.tab.play")} icon={<PlayMenuIcon className="w-[26px] h-[26px]" />} active={path.startsWith("/app/events") || path.startsWith("/app/competitions")} />
            <NavTab to="/app/connect" onPrefetch={() => prefetchTab("/app/connect")} label={t("shell.tab.connect")} icon={<Users className="w-[24px] h-[24px]" strokeWidth={2} />} active={path.startsWith("/app/connect")} dot={connectHasNew} />
            <NavTab to="/app/profile" onPrefetch={() => prefetchTab("/app/profile")} label={t("shell.tab.me")} icon={<User className="w-[24px] h-[24px]" strokeWidth={2} />} active={path.startsWith("/app/profile")} badge={matchesQ.data?.reduce((n, m) => n + (m.unread ?? 0), 0) ?? 0} />
          </div>
        </nav>
      )}
    </div>
  );
}

function NavTab({ to, label, ariaLabel, icon, active, highlight, badge, dot, onPrefetch }: { to: string; label: string; ariaLabel?: string; icon: React.ReactNode; active: boolean; highlight?: boolean; badge?: number; dot?: boolean; onPrefetch?: () => void }) {
  const t = useT();
  const isHighlight = highlight && !active;

  return (
    <Link to={to} aria-label={ariaLabel} onPointerDown={onPrefetch} onMouseEnter={onPrefetch} onTouchStart={onPrefetch} className={`flex min-h-[62px] flex-col items-center justify-center gap-1 px-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] relative ${active ? "text-[var(--cream)]" : isHighlight ? "text-[var(--ink)]" : "text-[var(--cream)]/85"}`}>
      <span className="relative">
        {icon}
        {!!badge && badge > 0 && (
          <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[var(--ink)] text-white text-[10px] font-bold flex items-center justify-center ink-ring">{badge > 9 ? "9+" : badge}</span>
        )}
        {dot && !active && (!badge || badge <= 0) && (
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--ink)] ink-ring" />
        )}
        {isHighlight && (
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[var(--ink)] ink-ring animate-ping" />
        )}
      </span>
      <span className="h-[1.15em] text-center leading-none whitespace-nowrap">{label}</span>
      {active && (
        <span className="absolute bottom-1.5 w-1 h-1 rounded-full bg-[var(--gold)]" />
      )}
      {isHighlight && (
        <span className="absolute -top-1 text-[8px] tracking-wider text-[var(--ink)] opacity-90">{t("shell.core")}</span>
      )}
    </Link>
  );
}

function DesktopTab({ to, label, icon, active, badge, dot, onPrefetch }: { to: string; label: string; icon: React.ReactNode; active: boolean; badge?: number; dot?: boolean; onPrefetch?: () => void }) {
  return (
    <Link
      to={to}
      onPointerDown={onPrefetch}
      onMouseEnter={onPrefetch}
      className={`relative flex items-center gap-2 px-3 py-2 rounded-full text-[11px] uppercase tracking-[0.14em] font-semibold transition-colors ${
        active
          ? "bg-[var(--ink)] text-[var(--paper)]"
          : "text-[var(--ink)]/80 hover:text-[var(--ink)] hover:bg-[var(--ink)]/5"
      }`}
    >
      <span className="relative flex items-center">
        {icon}
        {!!badge && badge > 0 && (
          <span className="absolute -top-1.5 -right-2 min-w-[14px] h-3.5 px-1 rounded-full bg-[var(--ink)] text-white text-[9px] font-bold flex items-center justify-center">{badge > 9 ? "9+" : badge}</span>
        )}
        {dot && !active && (!badge || badge <= 0) && (
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[var(--ink)]" />
        )}
      </span>
      <span>{label}</span>
    </Link>
  );
}

