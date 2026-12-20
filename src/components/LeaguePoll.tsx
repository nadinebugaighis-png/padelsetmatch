import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useTr } from "@/lib/i18n";
import { closeLeaguePoll, getLeaguePollState, getLeaguePollTotals, saveLeagueVote } from "@/lib/league-poll.functions";
import { leagueChoices, leagueChoiceHint, leagueChoiceLabel, leagueVotePercent, type LeagueChoice, type LeagueShare } from "@/lib/league-poll";

/** One-time, full-screen league question for players a week in. Voting or closing it ends it for good. */
export function LeaguePollPopup() {
  const tr = useTr();
  const read = useServerFn(getLeaguePollState);
  const save = useServerFn(saveLeagueVote);
  const close = useServerFn(closeLeaguePoll);
  const q = useQuery({ queryKey: ["league-poll-state"], queryFn: () => read(), staleTime: Infinity, retry: 1 });
  const [done, setDone] = useState(false);
  const [result, setResult] = useState<{ mine: LeagueChoice; shares: LeagueShare[] } | null>(null);
  const vote = useMutation({
    mutationFn: (choice: LeagueChoice) => save({ data: { choice } }),
    onSuccess: (res, choice) => {
      if (res.shares.length > 0) setResult({ mine: choice, shares: res.shares });
      else { setDone(true); toast.success(tr("Thanks, vote saved.", "Gracias, voto guardado.", "Merci, vote enregistré.")); }
    },
    onError: () => toast.error(tr("Vote not saved. Try again.", "No se ha guardado. Inténtalo de nuevo.", "Vote non enregistré. Réessaie.")),
  });
  const dismiss = useMutation({ mutationFn: () => close() });
  const open = (q.data?.show === true || result !== null) && !done;
  if (!open) return null;
  return (
    <Dialog open onOpenChange={(next) => { if (!next && !vote.isPending) { setDone(true); if (!result) dismiss.mutate(); } }}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="left-0 top-0 block h-dvh w-screen max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none border-0 bg-[var(--paper)] p-0 text-[var(--ink)] sm:rounded-none [&>button:last-child]:hidden"
      >
        <div className="mx-auto flex min-h-full max-w-md flex-col px-6 pb-10 pt-[calc(env(safe-area-inset-top)_+_1rem)]">
          <div className="flex justify-end">
            <DialogClose aria-label={tr("Close", "Cerrar", "Fermer")} className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2">
              <X className="h-6 w-6" strokeWidth={1.5} />
            </DialogClose>
          </div>
          <div className="my-auto py-6">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--ink)]/75">{tr("One quick question", "Una pregunta rápida", "Une question rapide")}</p>
            <DialogTitle className="mt-3 text-serif text-[40px] font-normal leading-[1.05] tracking-normal">{tr("Amateur League 2027", "Liga amateur 2027", "Ligue amateur 2027")}</DialogTitle>
            {result ? (
              <>
                <DialogDescription className="mt-4 text-[15px] leading-relaxed text-[var(--ink)]/85">
                  {tr("Thank you. This is how the club is leaning so far.", "Gracias. Así va el club de momento.", "Merci. Voici la tendance du club pour l’instant.")}
                </DialogDescription>
                <LeagueShares shares={result.shares} mine={result.mine} className="mt-8" />
                <DialogClose className="mt-9 flex h-12 w-full items-center justify-center rounded-full bg-[var(--ink)] text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--paper)] focus-visible:outline-2 focus-visible:outline-offset-2">
                  {tr("Done", "Listo", "Terminé")}
                </DialogClose>
              </>
            ) : (
              <>
                <DialogDescription className="mt-4 text-[15px] leading-relaxed text-[var(--ink)]/85">
                  {tr(
                    "We are planning a league in La Moraleja, Madrid: one match a week from January to March, with a final and a party to close.",
                    "Estamos preparando una liga en La Moraleja, Madrid: un partido por semana de enero a marzo, con final y fiesta de cierre.",
                    "Nous préparons une ligue à La Moraleja, Madrid : un match par semaine de janvier à mars, avec une finale et une fête.",
                  )}
                </DialogDescription>
                <h3 className="mb-3 mt-8 text-serif text-2xl">{tr("How would you play?", "¿Cómo jugarías?", "Comment jouerais-tu ?")}</h3>
                <div className="grid gap-2.5">
                  {leagueChoices.map((choice) => {
                    const hint = leagueChoiceHint(choice, tr);
                    return (
                      <button key={choice} type="button" disabled={vote.isPending} onClick={() => vote.mutate(choice)}
                        className="min-h-14 rounded-xl border border-[var(--ink)]/25 bg-white px-4 py-3 text-left transition hover:bg-[var(--club-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50">
                        <span className="block text-[15px] font-medium">{leagueChoiceLabel(choice, tr)}</span>
                        {hint && <span className="mt-0.5 block text-xs text-[var(--ink)]/75">{hint}</span>}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-5 text-xs text-[var(--ink)]/75" role="status">
                  {vote.isPending
                    ? tr("Saving…", "Guardando…", "Enregistrement…")
                    : tr("One tap. Just to see interest, no commitment.", "Un toque. Solo para ver el interés, sin compromiso.", "Un geste. Simple sondage, sans engagement.")}
                </p>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Percentages only, as hairline bars. Shared by the pop-up and the league page. */
export function LeagueShares({ shares, mine, className = "" }: { shares: LeagueShare[]; mine?: LeagueChoice; className?: string }) {
  const tr = useTr();
  return (
    <ul className={`grid gap-4 text-left ${className}`}>
      {shares.map(({ choice, percent }) => (
        <li key={choice}>
          <div className="flex items-baseline justify-between gap-3 text-[15px]">
            <span className={choice === mine ? "font-semibold" : ""}>
              {leagueChoiceLabel(choice, tr)}
              {choice === mine && <span className="ml-2 text-[10px] font-normal uppercase tracking-[0.18em] text-[var(--ink)]/75">{tr("Your vote", "Tu voto", "Ton vote")}</span>}
            </span>
            <span className="text-serif text-xl tabular-nums">{percent}%</span>
          </div>
          <div className="mt-1.5 h-[3px] w-full bg-[var(--ink)]/12" aria-hidden="true">
            <div className="h-full bg-[var(--ink)]" style={{ width: `${percent}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function LeaguePollResults() {
  const tr = useTr();
  const read = useServerFn(getLeaguePollTotals);
  const q = useQuery({ queryKey: ["league-poll-totals"], queryFn: () => read() });
  const rows = q.data ?? [];
  const total = rows.reduce((sum, r) => sum + Number(r.votes), 0);
  return <section className="rounded-2xl border border-[var(--ink)]/15 p-5"><h2 className="text-serif text-xl">{tr("League poll", "Encuesta de la liga", "Sondage de la ligue")} · {total}</h2>{q.isPending ? <p>Loading…</p> : q.isError ? <button onClick={() => q.refetch()}>Retry</button> : <div className="mt-3 space-y-2">{leagueChoices.map((choice) => { const count = rows.filter((r) => r.choice === choice).reduce((s, r) => s + Number(r.votes), 0); return <div key={choice} className="flex justify-between gap-3 text-sm"><span>{leagueChoiceLabel(choice, tr)}</span><span>{count} · {leagueVotePercent(count, total)}%</span></div>; })}</div>}<p className="mt-3 text-xs">{tr("One vote per player, in the app only, a week after joining.", "Un voto por jugador, solo en la app, una semana después de unirse.", "Un vote par joueur, dans l'app uniquement, une semaine après l'inscription.")}</p><button onClick={() => q.refetch()} className="mt-3 text-xs underline">{tr("Refresh", "Actualizar", "Actualiser")}</button></section>;
}
