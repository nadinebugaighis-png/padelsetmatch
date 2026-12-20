import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useTr } from "@/lib/i18n";
import { nativeShare } from "@/lib/native";
import { getLeagueVote, saveLeagueVote, getLeaguePollTotals } from "@/lib/league-poll.functions";
import { leagueChoices, leagueChoiceLabel, LEAGUE_POLL_URL, leagueVotePercent, type LeagueChoice } from "@/lib/league-poll";

export function LeaguePoll({ source }: { source: "app" | "web" }) {
  const tr = useTr();
  const qc = useQueryClient();
  const read = useServerFn(getLeagueVote);
  const save = useServerFn(saveLeagueVote);
  const q = useQuery({ queryKey: ["league-vote"], queryFn: () => read(), retry: 1 });
  const [editing, setEditing] = useState(false);
  const mutation = useMutation({
    mutationFn: (choice: LeagueChoice) => save({ data: { choice, source } }),
    onSuccess: (choice) => { qc.setQueryData(["league-vote"], choice); setEditing(false); },
    onError: () => toast.error(tr("Vote not saved. Try again.", "No se ha guardado. Inténtalo de nuevo.", "Vote non enregistré. Réessaie.")),
  });
  const voted = q.data && !editing;
  async function share() {
    const outcome = await nativeShare({ title: "PadelSetMatch · Liga 2027", text: tr("2027 amateur league · La Moraleja. Fixed pair or individual? Vote here:", "Liga amateur 2027 · La Moraleja. ¿Pareja fija o inscripción individual? Vota aquí:", "Ligue amateur 2027 · La Moraleja. Paire fixe ou inscription individuelle ? Vote ici :"), url: LEAGUE_POLL_URL });
    if (outcome === "copied") toast.success(tr("Link copied", "Enlace copiado", "Lien copié"));
    if (outcome === "unavailable") toast.error(tr("Could not share. Copy the link below.", "No se pudo compartir. Copia el enlace de abajo.", "Copie le lien ci-dessous."));
  }
  return <section aria-label={tr("League interest poll", "Encuesta de la liga", "Sondage de la ligue")} className="rounded-2xl border border-[var(--ink)]/15 bg-[var(--paper)] p-5 text-[var(--ink)] shadow-xs">
    <p className="text-[10px] uppercase tracking-[0.2em]">PadelSetMatch · {tr("Amateur league 2027", "Liga amateur 2027", "Ligue amateur 2027")}</p>
    <p className="mt-2 text-sm">{tr("La Moraleja, Madrid · proposed venue", "La Moraleja, Madrid · sede propuesta", "La Moraleja, Madrid · lieu proposé")}</p>
    <p className="mt-1 text-xs leading-relaxed text-[var(--ink)]/75">{tr("Jan–Mar · one match a week · final & social event in March", "Ene–mar · un partido por semana · final y fiesta en marzo", "Jan–mars · un match par semaine · finale et fête en mars")}</p>
    {voted ? <div className="py-5" role="status"><h2 className="flex items-center gap-2 text-serif text-2xl"><Check className="h-5 w-5" />{tr("Thanks, vote saved.", "Gracias, voto guardado.", "Merci, vote enregistré.")}</h2><p className="mt-2 text-sm">{leagueChoiceLabel(q.data!, tr)}</p><button type="button" onClick={() => setEditing(true)} className="mt-3 min-h-9 text-xs underline underline-offset-4">{tr("Change my vote", "Cambiar mi voto", "Modifier mon vote")}</button></div>
      : <><h2 className="mb-4 mt-5 text-serif text-2xl">{tr("How would you join?", "¿Cómo te apuntarías?", "Comment t'inscrirais-tu ?")}</h2><div className="grid gap-2">{leagueChoices.map((choice) => <button key={choice} type="button" disabled={q.isPending || mutation.isPending} onClick={() => mutation.mutate(choice)} className="min-h-12 rounded-xl border border-[var(--ink)]/25 bg-white px-4 py-3 text-left text-sm transition hover:bg-[var(--club-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50">{leagueChoiceLabel(choice, tr)}</button>)}</div>{mutation.isPending && <p role="status" className="mt-2 text-xs">{tr("Saving…", "Guardando…", "Enregistrement…")}</p>}{q.isError && <button type="button" onClick={() => q.refetch()} className="mt-2 text-xs underline">{tr("Retry", "Reintentar", "Réessayer")}</button>}</>}
    <p className="mt-4 text-[11px] text-[var(--ink)]/70">{tr("Interest only. Venue and dates to be confirmed.", "Solo interés. Sede y fechas por confirmar.", "Sondage d'intérêt. Lieu et dates à confirmer.")}</p>
    <div className="mt-3 flex items-center justify-between gap-3"><button type="button" onClick={() => void share()} className="flex min-h-10 items-center gap-2 text-xs"><Share2 className="h-4 w-4" />{tr("Share poll", "Compartir encuesta", "Partager")}</button>{source === "web" && <Link to="/download" className="text-xs underline">{tr("Get the app", "Descarga la app", "Télécharger")}</Link>}</div>
    {source === "web" && <p className="break-all text-[10px] text-[var(--ink)]/65">{LEAGUE_POLL_URL}</p>}
  </section>;
}

export function LeaguePollResults() {
  const tr = useTr();
  const read = useServerFn(getLeaguePollTotals);
  const q = useQuery({ queryKey: ["league-poll-totals"], queryFn: () => read() });
  const rows = q.data ?? [];
  const total = rows.reduce((sum, r) => sum + Number(r.votes), 0);
  return <section className="rounded-2xl border border-[var(--ink)]/15 p-5"><h2 className="text-serif text-xl">{tr("League poll", "Encuesta de la liga", "Sondage de la ligue")} · {total}</h2>{q.isPending ? <p>Loading…</p> : q.isError ? <button onClick={() => q.refetch()}>Retry</button> : <div className="mt-3 space-y-2">{leagueChoices.map((choice) => { const count = rows.filter((r) => r.choice === choice).reduce((s, r) => s + Number(r.votes), 0); return <div key={choice} className="flex justify-between gap-3 text-sm"><span>{leagueChoiceLabel(choice, tr)}</span><span>{count} · {leagueVotePercent(count, total)}%</span></div>; })}<p className="pt-3 text-xs">App: {rows.filter((r) => r.source === "app").reduce((s, r) => s + Number(r.votes), 0)} · Web / WhatsApp: {rows.filter((r) => r.source === "web").reduce((s, r) => s + Number(r.votes), 0)}</p></div>}<p className="mt-3 text-xs">{tr("Anonymous browser votes are indicative, not verified registrations.", "Los votos anónimos son orientativos, no inscripciones verificadas.", "Les votes anonymes ne sont pas des inscriptions vérifiées.")}</p><Link to="/league-poll" className="mt-3 inline-block text-xs underline">{tr("Open & share poll", "Abrir y compartir", "Ouvrir et partager")}</Link><button onClick={() => q.refetch()} className="ml-4 text-xs underline">{tr("Refresh", "Actualizar", "Actualiser")}</button></section>;
}