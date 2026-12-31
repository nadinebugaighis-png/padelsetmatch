import { useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { QrCode, X, Copy, Check, Share2 } from "lucide-react";
import { useI18n, useTr } from "@/lib/i18n";
import { recordAppShare } from "@/lib/app-shares";
import { DOWNLOAD_URL, QR_TARGET_URL, shareAppText } from "@/lib/store-link";
import { useQueryClient } from "@tanstack/react-query";

// Printed and in-app QR codes both point at the smart download link, so a scan
// opens the phone's own store instead of stopping at the website home page.
const QR_SRC = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=8&data=${encodeURIComponent(QR_TARGET_URL)}`;

/** QR code + share/copy for the app. Inside the app it opens from the + menu. */
export function ShareAppDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const tr = useTr();
  const { lang } = useI18n();
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(DOWNLOAD_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* ignore */ }
  };

  const qc = useQueryClient();
  const shareApp = async () => {
    const home = qc.getQueryData<{ locations?: string[] | null }>(["my-profile"])?.locations?.[0];
    const [{ nativeShare }, { communityLabel }] = await Promise.all([
      import("@/lib/native"),
      import("@/lib/communities"),
    ]);
    const outcome = await nativeShare({ title: "PadelSetMatch", text: shareAppText(lang, communityLabel(home)), url: DOWNLOAD_URL });
    if (outcome === "shared" || outcome === "copied") recordAppShare(outcome === "shared" ? "share_sheet" : "copy_link");
    if (outcome === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" onClick={onClose} className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4">
      <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-xs rounded-2xl bg-white p-6 shadow-2xl">
        <button type="button" onClick={onClose} aria-label={tr("Close", "Cerrar", "Fermer")}
          className="absolute right-3 top-3 rounded-full p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900">
          <X className="h-4 w-4" />
        </button>
        <h2 className="text-center text-sm font-semibold uppercase tracking-wider text-neutral-700">
          {tr("Share PadelSetMatch", "Comparte PadelSetMatch", "Partager PadelSetMatch")}
        </h2>
        <div className="mt-4 flex justify-center">
          <img src={QR_SRC} alt="QR code for PadelSetMatch" width={220} height={220} className="h-56 w-56 rounded-lg border border-neutral-200" />
        </div>
        <p className="mt-4 break-all text-center text-xs text-neutral-600">{DOWNLOAD_URL}</p>
        <button type="button" onClick={shareApp}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)] hover:opacity-90">
          <Share2 className="h-4 w-4" />
          {tr("Share app", "Compartir app", "Partager l’app")}
        </button>
        <button type="button" onClick={copyLink}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-[var(--ink)]/20 bg-white px-4 py-2 text-sm font-medium text-[var(--ink)] hover:bg-[var(--ink)]/5">
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? tr("Copied", "Copiado", "Copié") : tr("Copy link", "Copiar enlace", "Copier le lien")}
        </button>
      </div>
    </div>
  );
}

/** Public pages keep a small QR button; inside the app the + menu replaces it. */
export function QRShareButton() {
  const [open, setOpen] = useState(false);
  const pathname = useLocation({ select: (l) => l.pathname });
  if (pathname === "/" || pathname === "/app" || pathname.startsWith("/app/")) return null;
  // Club pages carry their own printed QR panel, so the app-share button would
  // only sit on top of it and get swallowed by the cookie notice.
  if (pathname.startsWith("/club/")) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Show QR code to share app"
        className="fixed bottom-20 right-3 z-50 flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white text-[color:var(--ink,#0d2929)] shadow-lg transition hover:scale-105 hover:shadow-xl md:bottom-4 md:right-4 md:h-12 md:w-12">
        <QrCode className="h-4 w-4 md:h-6 md:w-6" />
      </button>
      <ShareAppDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
