import { useEffect, useRef, useState } from "react";
import { askConfirm } from "@/lib/confirm";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUp, Check, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { HoldMenu } from "@/components/HoldMenu";
import { MessageText } from "@/components/MessageText";
import { useTr } from "@/lib/i18n";
import { draftAfterSuccessfulSend } from "@/lib/qa-safety";
import {
  deleteCompetitionMessage,
  editCompetitionMessage,
  listCompetitionMessages,
  sendCompetitionMessage,
} from "@/lib/competitions.functions";

/** Private chat for a pozo or americana's organiser and signed-up players. */
export function CompetitionChat({ competitionId, viewerId, canModerate }: {
  competitionId: string;
  viewerId: string;
  canModerate: boolean;
}) {
  const tr = useTr();
  const qc = useQueryClient();
  const list = useServerFn(listCompetitionMessages);
  const send = useServerFn(sendCompetitionMessage);
  const edit = useServerFn(editCompetitionMessage);
  const del = useServerFn(deleteCompetitionMessage);
  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [pending, setPending] = useState(false);
  const [typing, setTyping] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const blurTimer = useRef<number | undefined>(undefined);

  const key = ["competition-messages", competitionId] as const;
  const q = useQuery({
    queryKey: key,
    queryFn: () => list({ data: { id: competitionId } }),
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });
  const messages = q.data?.messages ?? [];

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  useEffect(() => {
    if (!typing) return;
    document.body.classList.add("chat-typing");
    return () => document.body.classList.remove("chat-typing");
  }, [typing]);
  useEffect(() => () => { if (blurTimer.current) window.clearTimeout(blurTimer.current); }, []);

  const refresh = async () => { await qc.invalidateQueries({ queryKey: key }); };
  const fail = (e: unknown, fallback: string) => toast.error(e instanceof Error ? e.message : fallback);

  async function onSend() {
    const body = text.trim();
    if (!body || pending) return;
    setPending(true);
    try {
      await send({ data: { id: competitionId, body } });
      setText((current) => draftAfterSuccessfulSend(current, body));
      await refresh();
    } catch (e) {
      fail(e, tr("Message not sent", "No se pudo enviar", "Message non envoyé"));
    } finally { setPending(false); }
  }

  async function onSaveEdit() {
    const body = editingText.trim();
    if (!editingId || !body || pending) return;
    setPending(true);
    try {
      await edit({ data: { messageId: editingId, body } });
      setEditingId(null);
      setEditingText("");
      await refresh();
    } catch (e) {
      fail(e, tr("Could not edit the message", "No se pudo editar", "Impossible de modifier"));
    } finally { setPending(false); }
  }

  async function onDelete(messageId: string) {
    if (!await askConfirm(tr("Delete this message?", "¿Borrar este mensaje?", "Supprimer ce message ?"))) return;
    try {
      await del({ data: { messageId } });
      if (editingId === messageId) { setEditingId(null); setEditingText(""); }
      await refresh();
    } catch (e) {
      fail(e, tr("Could not delete the message", "No se pudo borrar", "Impossible de supprimer"));
    }
  }

  const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <section id="competition-chat" className="mt-7 scroll-mt-6" aria-label={tr("Group chat", "Chat del grupo", "Chat de groupe")}>
      <h2 className="mb-2 text-[10px] uppercase tracking-[0.25em] text-foreground/60">{tr("Group chat", "Chat del grupo", "Chat de groupe")}</h2>
      <div ref={scroller} className="h-72 w-full max-w-full space-y-3 overflow-y-auto overscroll-contain rounded-2xl border border-[var(--ink)]/16 bg-white p-3">
        {q.isLoading ? (
          <div className="h-12 animate-pulse rounded-xl bg-[var(--ink)]/5" />
        ) : q.isError ? (
          <p className="py-8 text-center text-xs text-[var(--ink)]/76">{tr("Chat is unavailable. Try again shortly.", "El chat no está disponible. Inténtalo de nuevo.", "Le chat est indisponible. Réessaie dans un moment.")}</p>
        ) : messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--ink)]/76">{tr("No messages yet. Say hello to the group.", "Aún no hay mensajes. Saluda al grupo.", "Pas encore de messages. Dis bonjour au groupe.")}</p>
        ) : messages.map((m) => {
          const mine = m.sender_profile_id === viewerId;
          const isEditing = editingId === m.id;
          const moderate = !mine && canModerate;
          return (
            <div key={m.id} className={`flex w-full ${mine ? "justify-end" : "justify-start"}`}>
              <HoldMenu
                disabled={isEditing}
                copyText={m.body}
                copyLabel={tr("Copy", "Copiar", "Copier")}
                copiedLabel={tr("Copied", "Copiado", "Copié")}
                align={mine ? "end" : "start"}
                hint={mine
                  ? tr("Press and hold to edit or delete", "Mantén pulsado para editar o borrar", "Appui long pour modifier ou supprimer")
                  : tr("Press and hold for options", "Mantén pulsado para opciones", "Appui long pour les options")}
                items={mine ? [
                  { label: tr("Edit", "Editar", "Modifier"), icon: <Pencil className="h-4 w-4" />, onSelect: () => { setEditingId(m.id); setEditingText(m.body); } },
                  { label: tr("Delete", "Borrar", "Supprimer"), icon: <Trash2 className="h-4 w-4" />, destructive: true, onSelect: () => { void onDelete(m.id); } },
                ] : moderate ? [
                  { label: tr("Delete message", "Borrar mensaje", "Supprimer le message"), icon: <Trash2 className="h-4 w-4" />, destructive: true, onSelect: () => { void onDelete(m.id); } },
                ] : []}
                className={`max-w-[85%] min-w-0 rounded-2xl px-3 py-2 text-[14.5px] leading-snug ${mine ? "bg-[var(--club-soft)] text-[var(--ink)]" : "border border-[var(--ink)]/12 bg-[var(--paper-2)] text-[var(--ink)]"}`}
              >
                {!mine && <div className="mb-0.5 text-[10px] font-semibold uppercase tracking-widest text-[var(--pitch)]">{m.sender?.first_name ?? tr("Player", "Jugador", "Joueur")}</div>}
                {isEditing ? (
                  <form onSubmit={(e) => { e.preventDefault(); void onSaveEdit(); }} className="flex w-[min(16rem,72vw)] max-w-full flex-col gap-2">
                    <textarea
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value.slice(0, 2000))}
                      className="w-full resize-none rounded-lg bg-[var(--paper)] p-2 text-base text-[var(--ink)] outline-none ring-1 ring-[var(--ink)]/15 focus:ring-[var(--ink)]/40"
                      rows={2}
                      autoFocus
                      aria-label={tr("Edit message", "Editar mensaje", "Modifier le message")}
                    />
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => { setEditingId(null); setEditingText(""); }} className="grid h-8 w-8 place-items-center rounded-full" aria-label={tr("Cancel", "Cancelar", "Annuler")}><X className="h-4 w-4" /></button>
                      <button type="submit" disabled={!editingText.trim() || pending} className="grid h-8 w-8 place-items-center rounded-full bg-[var(--ink)] text-[var(--paper)] disabled:opacity-30" aria-label={tr("Save", "Guardar", "Enregistrer")}><Check className="h-4 w-4" /></button>
                    </div>
                  </form>
                ) : (
                  <div className="whitespace-pre-wrap break-words">
                    <MessageText body={m.body} />
                    <span className="ml-2 inline-flex translate-y-0.5 items-center gap-1 whitespace-nowrap text-[10px] text-[var(--ink)]/62">
                      {m.edited_at && tr("edited", "editado", "modifié")} {time(m.created_at)}
                    </span>
                  </div>
                )}
              </HoldMenu>
            </div>
          );
        })}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void onSend(); }} className="mt-2 grid w-full max-w-full grid-cols-[minmax(0,1fr)_auto] gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 2000))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void onSend(); }
          }}
          onFocus={() => { if (blurTimer.current) window.clearTimeout(blurTimer.current); setTyping(true); }}
          onBlur={() => { if (blurTimer.current) window.clearTimeout(blurTimer.current); blurTimer.current = window.setTimeout(() => setTyping(false), 400); }}
          placeholder={tr("Message the group…", "Escribe al grupo…", "Écris au groupe…")}
          aria-label={tr("Message the group", "Mensaje al grupo", "Message au groupe")}
          rows={1}
          enterKeyHint="send"
          className="min-h-11 min-w-0 resize-none rounded-full border border-[var(--ink)]/22 bg-white px-4 py-2.5 text-base leading-6 text-[var(--ink)] outline-none placeholder:text-[var(--ink)]/55 focus:ring-1 focus:ring-[var(--ink)]/40"
        />
        <button type="submit" disabled={!text.trim() || pending} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--ink)] text-[var(--paper)] disabled:opacity-30" aria-label={tr("Send", "Enviar", "Envoyer")}>
          <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
        </button>
      </form>
    </section>
  );
}
