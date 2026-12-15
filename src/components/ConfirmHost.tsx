import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { setConfirmListener, splitConfirmMessage, type ConfirmRequest } from "@/lib/confirm";
import { useTr } from "@/lib/i18n";

/** Mounted once in the root layout; shows every askConfirm() question. */
export function ConfirmHost() {
  const tr = useTr();
  const [request, setRequest] = useState<ConfirmRequest | null>(null);

  useEffect(() => {
    setConfirmListener((next) => {
      setRequest((current) => {
        current?.resolve(false);
        return next;
      });
    });
    return () => setConfirmListener(null);
  }, []);

  function answer(ok: boolean) {
    request?.resolve(ok);
    setRequest(null);
  }

  const parts = request ? splitConfirmMessage(request.message) : null;

  return (
    <AlertDialog open={request !== null} onOpenChange={(open) => { if (!open) answer(false); }}>
      <AlertDialogContent className="w-[calc(100vw-2.5rem)] max-w-[22rem] gap-0 rounded-[22px] border-[var(--gold)]/45 bg-white p-6 sm:rounded-[22px]">
        <AlertDialogHeader className="gap-2 text-center sm:text-center">
          <span aria-hidden className="mx-auto mb-1 h-px w-10 bg-[var(--gold)]" />
          <AlertDialogTitle className="[font-family:var(--font-serif)] text-[21px] font-normal normal-case leading-snug tracking-normal text-[var(--ink)]">{parts?.title}</AlertDialogTitle>
          {parts?.detail
            ? <AlertDialogDescription className="text-[14px] leading-relaxed text-[var(--ink)]/80">{parts.detail}</AlertDialogDescription>
            : <AlertDialogDescription className="sr-only">{parts?.title}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-6 flex-col-reverse gap-2 sm:flex-col-reverse sm:space-x-0">
          <AlertDialogCancel onClick={() => answer(false)} className="mt-0 h-11 w-full rounded-full border-[var(--ink)]/20 bg-white text-[var(--ink)]">
            {request?.cancelLabel ?? tr("Not now", "Ahora no", "Pas maintenant")}
          </AlertDialogCancel>
          <AlertDialogAction onClick={() => answer(true)} className="h-11 w-full rounded-full bg-[var(--ink)] text-[var(--cream)] hover:bg-[var(--ink)]/90">
            {request?.confirmLabel ?? tr("Yes, continue", "Sí, continuar", "Oui, continuer")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
