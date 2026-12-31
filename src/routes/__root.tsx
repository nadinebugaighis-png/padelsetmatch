import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  ClientOnly,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { supabase } from "@/integrations/supabase/client";
import { Toaster } from "@/components/ui/sonner";
import { ConfirmHost } from "@/components/ConfirmHost";
import { I18nProvider } from "@/lib/i18n";
import { CookieBanner, cookieNoticeVisibilityScript } from "@/components/CookieBanner";
import { UpdatePrompt } from "@/components/UpdatePrompt";
import { authStorageGuardScript } from "@/lib/auth-storage-guard";

const LazyQRShareButton = lazy(() =>
  import("@/components/QRShareButton").then((m) => ({ default: m.QRShareButton })),
);

function readLang(): "en" | "es" {
  try {
    const stored = typeof localStorage !== "undefined" ? localStorage.getItem("padel_lang_v1") : null;
    if (stored === "es" || stored === "en") return stored;
  } catch { /* ignore */ }
  if (typeof navigator !== "undefined") {
    const langs = (navigator.languages ?? [navigator.language ?? "en"]).map((s) => s.toLowerCase());
    if (langs.some((l) => l.startsWith("es"))) return "es";
  }
  return "en";
}

function NotFoundComponent() {
  const es = readLang() === "es";
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground/80">{es ? "Página no encontrada" : "Page not found"}</h2>
        <div className="mt-6">
          <Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            {es ? "Ir al inicio" : "Go home"}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const err = error instanceof Error ? error : new Error(String(error));
  const router = useRouter();
  const es = readLang() === "es";
  useEffect(() => {
    reportLovableError(err, { boundary: "tanstack_root_error_component" });
    void import("@/lib/telemetry").then((m) =>
      m.reportError(err, { fatal: true, props: { boundary: "root_error_component" } }),
    ).catch(() => {});
  }, [err]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">{es ? "Algo salió mal" : "Something went wrong"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{es ? "Inténtalo de nuevo." : "Please try again."}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => { router.invalidate(); reset(); }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            {es ? "Reintentar" : "Retry"}
          </button>
        </div>
      </div>
    </div>
  );
}



export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#FDFBF7" },
      { name: "google-site-verification", content: "hUrLW6Jn0UNaoztb_i-TMMuE8abZnBgXkIhi5Yn7pCU" },

      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { title: "PadelSetMatch · Your local padel community" },
      { name: "description", content: "Find padel players in your neighborhood and clubs. Games, coaches and Pozos & Americanas with people who share your level and playing style." },
      { property: "og:site_name", content: "PadelSetMatch" },
      { property: "og:title", content: "PadelSetMatch · Your local padel community" },
      { property: "og:description", content: "Find padel players in your neighborhood and clubs. Games, coaches and Pozos & Americanas with people who share your level and playing style." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
    scripts: [
      // Must run before the auth client starts: keeps the newest sign-in after reloads.
      { children: authStorageGuardScript() },
      { children: cookieNoticeVisibilityScript() },
      {
        children: `(() => {
          const native = window.Capacitor?.isNativePlatform?.() || window.webkit?.messageHandlers?.bridge || window.androidBridge;
          if (native) document.documentElement.classList.add('native-app');
        })();`,
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              name: "PadelSetMatch",
              url: "https://padelsetmatch.com",
              logo: "https://padelsetmatch.com/icon-512.png",
              description:
                "Free social padel app for finding players and open games in your own area. Started in Madrid, with communities in London, Miami, Marbella and Dubai.",
              sameAs: [
                "https://apps.apple.com/app/padel-set-match/id6798219696",
                "https://play.google.com/store/apps/details?id=com.moorisharches.padelsetmatch",
              ],
            },
            {
              "@type": "WebSite",
              name: "PadelSetMatch",
              url: "https://padelsetmatch.com",
            },
          ],
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});


function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><HeadContent /></head>
      <body>
        <div className="native-entry-cover" aria-hidden="true">
          <span className="h-7 w-7 rounded-full border-2 border-ink/20 border-t-ink motion-safe:animate-spin" />
        </div>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  useEffect(() => {
    // Crash reporting + analytics (web and the native iOS/Android shell)
    void import("@/lib/telemetry").then((m) => {
      m.initTelemetry();
      m.trackScreen(window.location.pathname);
    }).catch(() => {});
    const unsubNav = router.subscribe("onResolved", ({ toLocation }) => {
      void import("@/lib/telemetry").then((m) => m.trackScreen(toLocation.pathname)).catch(() => {});
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    let removeTap: (() => void) | undefined;
    let removeMatchLink: (() => void) | undefined;
    let disposed = false;
    // The head script marks native shells before paint. Web visits should not
    // download Capacitor helpers that would immediately no-op.
    if (document.documentElement.classList.contains("native-app")) {
      void import("@/lib/native").then((m) => m.initNativeShell()).catch(() => {});
      void import("@/lib/native").then((m) => m.listenForNativeNotificationTap((path) => {
        void router.navigate({ to: path });
      })).then((remove) => { if (disposed) remove(); else removeTap = remove; }).catch(() => {});
      void import("@/lib/native").then((m) => m.listenForNativeMatchLink((path) => {
        void router.navigate({ to: path });
      })).then((remove) => { if (disposed) remove(); else removeMatchLink = remove; }).catch(() => {});
    }

    // Register the service worker for push notifications (production only)

    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      const isPreview = /^(?:id-preview|preview)--/.test(location.hostname)
        || location.hostname.endsWith(".lovableproject.com")
        || location.hostname.endsWith(".lovableproject-dev.com");
      if (!isPreview) {
        navigator.serviceWorker.getRegistration("/sw.js").then((existing) => {
          if (!existing) navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
        });
      }
    }
    return () => { disposed = true; removeTap?.(); removeMatchLink?.(); sub.subscription.unsubscribe(); unsubNav(); };
  }, [router, queryClient]);
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <Outlet />
        <Toaster position="top-center" />
        <ConfirmHost />
        <CookieBanner />
        <ClientOnly>
          <Suspense fallback={null}>
            <LazyQRShareButton />
          </Suspense>
        </ClientOnly>
        <UpdatePrompt />
      </I18nProvider>
    </QueryClientProvider>
  );
}
