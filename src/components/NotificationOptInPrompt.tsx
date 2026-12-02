import { useCallback, useEffect, useState } from "react";
import { Bell, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTr } from "@/lib/i18n";
import {
  getVapidPublicKey,
  saveMyDeviceToken,
  saveMyPushSubscription,
} from "@/lib/notifications.functions";
import { pushSupported, subscribeToPush } from "@/lib/push-client";
import {
  hasNotificationPromptBeenSeen,
  markNotificationPromptSeen,
  shouldShowNotificationPrompt,
} from "@/lib/notification-opt-in";

export function NotificationOptInPrompt({ profileId }: { profileId: string }) {
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const getVapid = useServerFn(getVapidPublicKey);
  const saveWebSubscription = useServerFn(saveMyPushSubscription);
  const saveDeviceToken = useServerFn(saveMyDeviceToken);

  const registerNativeDevice = useCallback(async () => {
    const { registerNativePush } = await import("@/lib/native");
    const token = await registerNativePush();
    if (!token) return false;
    await saveDeviceToken({ data: { token, platform: "ios" } });
    return true;
  }, [saveDeviceToken]);

  useEffect(() => {
    let cancelled = false;
    let promptTimer: ReturnType<typeof setTimeout> | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    const offerPrompt = (nativeIos = false) => {
      if (!shouldShowNotificationPrompt({
        supported: true,
        permission: "default",
        seen: hasNotificationPromptBeenSeen(localStorage, profileId),
        now: new Date(),
        nativeIos,
      })) return;
      const showWhenScreenIsClear = () => {
        if (cancelled || hasNotificationPromptBeenSeen(localStorage, profileId)) return;
        // First-time players finish the member guide before this one-time ask.
        if (document.querySelector('[role="dialog"][data-state="open"]')) {
          promptTimer = setTimeout(showWhenScreenIsClear, 1000);
          return;
        }
        markNotificationPromptSeen(localStorage, profileId);
        setOpen(true);
      };
      promptTimer = setTimeout(showWhenScreenIsClear, 900);
    };

    const registerGrantedDevice = async () => {
      try {
        const registered = await registerNativeDevice();
        if (!registered) throw new Error("No device token");
      } catch {
        if (!cancelled) retryTimer = setTimeout(() => { void registerGrantedDevice(); }, 60000);
      }
    };

    const prepare = async () => {
      try {
        const native = await import("@/lib/native");
        if (native.isNative()) {
          if (native.nativePlatform() !== "ios") return;
          const permission = await native.getNativePushPermission();
          if (cancelled) return;
          if (permission === "granted") {
            await registerGrantedDevice();
            return;
          }
          // In the iPhone app, ask the phone straight away (once per account on this device):
          // notifications start on and players can switch them off in Settings or on the Me page.
          if (permission === "prompt" || permission === "prompt-with-rationale") {
            if (hasNotificationPromptBeenSeen(localStorage, profileId)) return;
            markNotificationPromptSeen(localStorage, profileId);
            promptTimer = setTimeout(() => { if (!cancelled) void registerGrantedDevice(); }, 1500);
          }
          return;
        }
      } catch {
        return;
      }

      if (!pushSupported() || Notification.permission !== "default") return;
      offerPrompt();
    };

    void prepare();
    return () => {
      cancelled = true;
      if (promptTimer) clearTimeout(promptTimer);
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [profileId, registerNativeDevice]);

  const notificationsOff = () => {
    setOpen(false);
    toast.message(tr("Notifications are off", "Notificaciones desactivadas", "Notifications désactivées"), {
      description: tr(
        "You can allow them later in your phone's Settings.",
        "Puedes activarlas más tarde en los Ajustes de tu teléfono.",
        "Tu peux les autoriser plus tard dans les Réglages de ton téléphone.",
      ),
    });
  };

  const enable = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const native = await import("@/lib/native");
      if (native.isNative() && native.nativePlatform() === "ios") {
        const registered = await registerNativeDevice();
        if (!registered) {
          notificationsOff();
          return;
        }
      } else {
        const { key } = await getVapid();
        if (!key) throw new Error("Missing push key");
        const subscription = await subscribeToPush(key);
        if (!subscription) {
          if (Notification.permission === "denied") {
            notificationsOff();
            return;
          }
          throw new Error("Could not subscribe");
        }
        await saveWebSubscription({
          data: {
            endpoint: subscription.endpoint,
            p256dh: subscription.p256dh,
            auth: subscription.auth,
            userAgent: navigator.userAgent,
          },
        });
      }
      setOpen(false);
      toast.success(tr("Notifications on", "Notificaciones activadas", "Notifications activées"));
    } catch {
      toast.error(tr(
        "Couldn't turn on notifications. Please try again.",
        "No se pudieron activar las notificaciones. Inténtalo de nuevo.",
        "Impossible d'activer les notifications. Réessaie.",
      ));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!busy) setOpen(next); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-sm gap-0 rounded-[24px] border-[var(--ink)]/15 bg-[var(--paper)] p-6 text-[var(--ink)] shadow-[var(--shadow-elevated)]">
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--gold)]/35 bg-[var(--paper-2)]">
          <Bell className="h-5 w-5 text-[var(--ink)]" strokeWidth={1.7} />
        </div>
        <DialogHeader className="mt-5 text-left">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--ink)]/60">
            {tr("Stay in the loop", "No te pierdas nada", "Reste informé·e")}
          </p>
          <DialogTitle className="pt-1 font-serif text-[28px] font-normal leading-tight tracking-tight text-[var(--ink)]">
            {tr("Never miss a game", "No te pierdas ni un partido", "Ne manque aucun match")}
          </DialogTitle>
          <DialogDescription className="pt-2 text-[15px] leading-relaxed text-[var(--ink)]/75">
            {tr(
              "Turn on notifications to know when players join your games or message you.",
              "Activa las notificaciones para saber cuándo se unen jugadores a tus partidos o te escriben.",
              "Active les notifications pour savoir quand des joueurs rejoignent tes matchs ou t'écrivent.",
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-6 space-y-2">
          <Button
            onClick={() => { void enable(); }}
            disabled={busy}
            className="h-11 w-full rounded-full bg-[var(--ink)] text-[var(--paper)] hover:bg-[var(--ink)]/90"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {tr("Turn on", "Activar", "Activer")}
          </Button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            disabled={busy}
            className="h-10 w-full rounded-full text-[13px] font-medium text-[var(--ink)]/65 hover:text-[var(--ink)] disabled:opacity-50"
          >
            {tr("Not now", "Ahora no", "Pas maintenant")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
