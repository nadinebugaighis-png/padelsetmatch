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

/** Quiet line under my latest message. Pass names for a group chat, none for a private one. */
export function SeenLine({ names, group }: { names: string[]; group: boolean }) {
  const tr = useTr();
  if (group && names.length === 0) return null;
  const text = group
    ? `${tr("Seen by", "Visto por", "Vu par")} ${names.join(", ")}`
    : tr("Seen", "Visto", "Vu");
  return <div data-testid="chat-seen-line" className="mt-1 px-1 text-serif italic text-[12px] leading-none text-[var(--ink)]/65">{text}</div>;
}
