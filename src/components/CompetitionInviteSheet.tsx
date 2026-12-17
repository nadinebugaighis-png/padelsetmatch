import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy, MessageCircle, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { inviteToCompetition, listCompetitionInvitables } from "@/lib/competitions.functions";
import { competitionInviteText } from "@/lib/competitions";
import { useTr } from "@/lib/i18n";
import { openWhatsAppShare } from "@/lib/native";
import { photoSrc } from "@/lib/photo-src";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import { playerLevel } from "@/lib/level-label";

type Props = { competitionId: string; title: string; club: string; onClose: () => void };

/** Invite players from the app and share a link on WhatsApp for players outside it. */
export function CompetitionInviteSheet({ competitionId, title, club, onClose }: Props) {
  const tr = useTr();
  const qc = useQueryClient();
  const list = useServerFn(listCompetitionInvitables);
  const invite = useServerFn(inviteToCompetition);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDebounced(search.trim()), 250); return () => clearTimeout(t); }, [search]);

  const q = useQuery({
    queryKey: ["competition-invitables", competitionId, debounced],
    queryFn: () => list({ data: { id: competitionId, search: debounced || undefined } }),
  });
  const people = q.data?.people ?? [];
  const link = typeof window !== "undefined" ? `${window.location.origin}/app/competitions/${competitionId}` : "";
  const text = `${competitionInviteText(title, club, tr)} ${link}`;

  function toggle(id: string) {
    setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else if (n.size < 40) n.add(id); return n; });
  }
  async function send() {
    if (!selected.size) return;
    setSending(true);
    try {
      const { sent } = await invite({ data: { id: competitionId, invitees: [...selected] } });
      toast.success(tr(`${sent} invited`, `${sent} invitados`, `${sent} invités`));
      setSelected(new Set());
      qc.invalidateQueries({ queryKey: ["competition-invitables", competitionId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr("Could not send", "No se pudo enviar", "Envoi impossible"));
    } finally { setSending(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(link); toast.success(tr("Link copied", "Enlace copiado", "Lien copié")); }
    catch { toast.error(tr("Could not copy the link", "No se pudo copiar el enlace", "Impossible de copier le lien")); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--ink)]/50 backdrop-blur-sm pt-10" onClick={onClose}>
      <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[min(92dvh,100%)] sm:max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[var(--ink)]/16 bg-[var(--paper)] shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-[var(--ink)]/14 bg-[var(--paper-2)]">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-[0.2em] text-[var(--ink)]/76 truncate">{title}</div>
            <h2 className="mt-1 font-serif text-2xl text-[var(--ink)]">{tr("Invite players", "Invitar jugadores", "Inviter des joueurs")}</h2>
          </div>
          <button onClick={onClose} aria-label={tr("Close", "Cerrar", "Fermer")} className="h-9 w-9 grid place-items-center rounded-full border border-[var(--ink)]/22 bg-[var(--paper)] text-[var(--ink)]/80"><X className="w-4 h-4" /></button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-5 space-y-5">
          <section className="space-y-2">
            <h3 className="text-[11px] uppercase tracking-[0.2em] text-[var(--ink)]/82">{tr("Players outside the app", "Jugadores fuera de la app", "Joueurs hors de l'app")}</h3>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => void openWhatsAppShare(text)}><MessageCircle className="size-4" />WhatsApp</Button>
              <Button variant="outline" onClick={copy}><Copy className="size-4" />{tr("Copy link", "Copiar enlace", "Copier le lien")}</Button>
            </div>
          </section>
          <section>
            <h3 className="mb-2 text-[11px] uppercase tracking-[0.2em] text-[var(--ink)]/82">{tr("Players in the app", "Jugadores en la app", "Joueurs dans l'app")}</h3>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} autoComplete="off"
              aria-label={tr("Search players by name", "Buscar jugadores por nombre", "Rechercher un joueur")}
              placeholder={tr("Search by name", "Buscar por nombre", "Rechercher par nom")}
              className="mb-3 w-full rounded-full border border-[var(--ink)]/22 bg-white px-4 py-3 text-base text-[var(--ink)] outline-none placeholder:text-[var(--ink)]/55" />
            {q.isLoading ? <p className="text-xs text-[var(--ink)]/76">{tr("Loading…", "Cargando…", "Chargement…")}</p>
              : people.length === 0 ? <p className="text-xs text-[var(--ink)]/80">{tr("No players found. Share the link on WhatsApp.", "No hay jugadores. Comparte el enlace por WhatsApp.", "Aucun joueur. Partage le lien sur WhatsApp.")}</p>
              : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {people.map((p) => {
                    const done = p.joined || p.invited;
                    const sel = selected.has(p.id);
                    return (
                      <button key={p.id} type="button" disabled={done} onClick={() => toggle(p.id)}
                        className={`relative flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center ${done ? "opacity-55 border-[var(--ink)]/14" : sel ? "border-[var(--ink)] bg-[var(--ink)]/5" : "border-[var(--ink)]/16 bg-white"}`}>
                        <div className="size-12 overflow-hidden rounded-full bg-[var(--paper-2)]">{p.photo_url && <PlayerPhoto fallback={null} src={photoSrc(p.photo_url, 240)} alt="" className="h-full w-full object-cover" />}</div>
                        <span className="text-xs text-[var(--ink)] truncate w-full">{p.first_name}</span>
                        <span className="text-[10px] text-[var(--ink)]/70">{p.joined ? tr("In", "Dentro", "Inscrit") : p.invited ? tr("Invited", "Invitado", "Invité") : (p.level_rating != null ? playerLevel(null, p.level_rating, tr) : "")}</span>
                        {sel && <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-[var(--ink)] text-[var(--cream)]"><Check className="size-3" /></span>}
                      </button>
                    );
                  })}
                </div>
              )}
          </section>
        </div>
        <div className="shrink-0 border-t border-[var(--ink)]/14 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button className="w-full" disabled={!selected.size || sending} onClick={send}>
            {sending ? tr("Sending…", "Enviando…", "Envoi…") : !selected.size ? tr("Select players to invite", "Elige jugadores para invitar", "Choisis des joueurs à inviter") : tr(`Send ${selected.size} invitation${selected.size === 1 ? "" : "s"}`, `Enviar ${selected.size} invitación${selected.size === 1 ? "" : "es"}`, `Envoyer ${selected.size} invitation${selected.size === 1 ? "" : "s"}`)}
          </Button>
        </div>
      </div>
    </div>
  );
}
