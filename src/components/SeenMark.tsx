import { Check, CheckCheck } from "lucide-react";
import { useTr } from "@/lib/i18n";

/** Discreet tick beside the time on my own messages: one for sent, two once everyone has seen it. */
export function SeenTick({ seen, className = "" }: { seen: boolean; className?: string }) {
  const tr = useTr();
  const label = seen ? tr("Seen", "Visto", "Vu") : tr("Sent", "Enviado", "Envoyé");
  const Icon = seen ? CheckCheck : Check;
  return (
    <span role="img" aria-label={label} data-seen={seen ? "true" : "false"} className={`inline-flex align-[-2px] ${className}`}>
      <Icon className={`h-3.5 w-3.5 ${seen ? "text-[var(--court)]" : "opacity-55"}`} strokeWidth={2} />
    </span>
  );
}
