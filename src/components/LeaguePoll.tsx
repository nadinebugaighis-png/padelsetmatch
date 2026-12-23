import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useTr } from "@/lib/i18n";
import { closeLeaguePoll, getLeaguePollContacts, getLeaguePollShares, getLeaguePollState, getLeaguePollTotals, saveLeagueVote } from "@/lib/league-poll.functions";
import { leagueChoices, leagueChoiceHint, leagueChoiceLabel, leagueVotePercent, type LeagueChoice, type LeagueShare } from "@/lib/league-poll";

function useLeagueState() {
  const read = useServerFn(getLeaguePollState);
  return useQuery({ queryKey: ["league-poll-state"], queryFn: () => read(), staleTime: 60_000, retry: 1 });
}

/** A navigation shortcut, not another Home voting card. */
export function LeagueDiscoveryLink() {
  const tr = useTr();
  const state = useLeagueState();
  const qc = useQueryClient();
  const close = useServerFn(closeLeaguePoll);
  const dismiss = useMutation({
    mutationFn: () => close(),
    onSuccess: () => {
      qc.setQueryData(["league-poll-state"], (previous: unknown) => previous && typeof previous === "object" ? { ...previous, show: false, homeVisible: false } : previous);
      void qc.invalidateQueries({ queryKey: ["league-poll-state"] });
    },
    onError: () => toast.error(tr("Could not dismiss. Please try again.", "No se pudo cerrar. Inténtalo de nuevo.", "Impossible de fermer. Réessaie.")),
  });
  if (state.data?.homeVisible !== true) return null;
  return <div className="relative mt-4">
    <button type="button" aria-label={tr("Dismiss league announcement", "Cerrar anuncio de la liga", "Fermer l’annonce de la ligue")} disabled={dismiss.isPending} onClick={() => dismiss.mutate()} className="absolute right-0 top-0 flex size-11 items-center justify-center rounded-full text-[var(--ink)]/75 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"><X className="size-4" strokeWidth={1.5} /></button>
    <Link to="/app/competitions" search={state.data?.canVote ? { league: "open" } : {}} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-[var(--ink)]/15 bg-white pl-4 pr-11 py-3 text-[var(--ink)] shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2">
    <span className="min-w-0">
      <span className="flex flex-wrap items-center gap-x-2 text-[10px] font-semibold uppercase tracking-[0.14em]">
        {state.data?.canVote && <span className="text-[var(--pitch)]">{tr("New", "Nuevo", "Nouveau")}</span>}
        <span>{tr("Pozos & Americanas", "Pozos y Americanas", "Pozos et Americanas")}</span>
      </span>
      <span className="mt-1 block text-serif text-xl leading-tight">{tr("Amateur League 2027", "Liga amateur 2027", "Ligue amateur 2027")}</span>
      <span className="mt-1 block text-xs text-[var(--ink)]/80">{state.data?.canVote ? tr("Discover the league and have your say", "Descubre la liga y da tu opinión", "Découvre la ligue et donne ton avis") : tr("Discover what’s planned", "Descubre lo que estamos preparando", "Découvre ce qui se prépare")}</span>
    </span>
    <ArrowRight className="size-5 shrink-0" strokeWidth={1.5} />
  </Link></div>;
}

/** Manual voting is available immediately; dismissing the automatic prompt does not block it. */
export function LeagueVoting({ className = "mt-7 border-t border-[var(--ink)]/15 pt-6" }: { className?: string }) {
  const tr = useTr();
  const qc = useQueryClient();
  const state = useLeagueState();
  const save = useServerFn(saveLeagueVote);
  const readShares = useServerFn(getLeaguePollShares);
  const shares = useQuery({ queryKey: ["league-poll-shares"], queryFn: () => readShares(), staleTime: 60_000 });
  const [saved, setSaved] = useState(false);
  const vote = useMutation({
    mutationFn: (choice: LeagueChoice) => save({ data: { choice } }),
    onSuccess: (res) => {
      setSaved(true);
      qc.setQueryData(["league-poll-shares"], res.shares);
      qc.setQueryData(["league-poll-state"], { show: false, canVote: false, voted: true, homeVisible: false });
      qc.invalidateQueries({ queryKey: ["league-poll-state"] });
      qc.invalidateQueries({ queryKey: ["league-poll-totals"] });
    },
  });
  return <section className={className}>
    {state.isPending ? <p role="status">{tr("Loading your vote…", "Cargando tu voto…", "Chargement de ton vote…")}</p> : state.isError ? <button type="button" onClick={() => state.refetch()} className="min-h-11 text-sm underline">{tr("Could not load voting. Try again", "No se pudo cargar. Inténtalo de nuevo", "Impossible de charger. Réessaie")}</button> : state.data?.canVote && !saved ? <>
      <h3 className="text-serif text-2xl">{tr("How would you play?", "¿Cómo jugarías?", "Comment jouerais-tu ?")}</h3>
      <div className="mt-4 grid gap-2.5">
        {leagueChoices.map((choice) => <button key={choice} type="button" disabled={vote.isPending} onClick={() => vote.mutate(choice)} className="min-h-14 rounded-xl border border-[var(--ink)]/25 bg-white px-4 py-3 text-left transition hover:bg-[var(--club-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50">
          <span className="block text-[15px] font-medium">{leagueChoiceLabel(choice, tr)}</span>
          {leagueChoiceHint(choice, tr) && <span className="mt-0.5 block text-xs text-[var(--ink)]/75">{leagueChoiceHint(choice, tr)}</span>}
        </button>)}
      </div>
      <p role="status" className="mt-4 text-xs text-[var(--ink)]/80">{vote.isPending ? tr("Saving…", "Guardando…", "Enregistrement…") : tr("One vote per player. Interest only, not registration.", "Un voto por jugador. Solo interés, no inscripción.", "Un vote par joueur. Sondage d’intérêt, pas une inscription.")}</p>
      {vote.isError && <p role="alert" className="mt-3 text-sm">{tr("Vote not saved. Please try again.", "No se ha guardado. Inténtalo de nuevo.", "Vote non enregistré. Réessaie.")}</p>}
    </> : state.data?.voted || saved ? <p role="status" className="text-[15px] font-medium">{saved ? tr("Thank you. Your vote is saved.", "Gracias. Tu voto está guardado.", "Merci. Ton vote est enregistré.") : tr("You have already voted.", "Ya has votado.", "Tu as déjà voté.")}</p> : null}
    {shares.data && shares.data.length > 0 && <div className="mt-7">
      <h3 className="text-[10px] uppercase tracking-[0.22em] text-[var(--ink)]/75">{tr("How players are voting", "Así votan los jugadores", "Le vote des joueurs")}</h3>
      <LeagueShares shares={shares.data} className="mt-5" />
    </div>}
  </section>;
}

/** The same choices straight on the Pozos page, only for players who can still vote; stays for the thank-you. */
export function LeagueInlineVote() {
  const tr = useTr();
  const state = useLeagueState();
  const canVote = state.data?.canVote === true;
  const [shown, setShown] = useState(false);
  useEffect(() => { if (canVote) setShown(true); }, [canVote]);
  if (!shown) return null;
  return <div className="mb-7 rounded-xl border border-[var(--ink)]/15 bg-white px-5 py-5 text-[var(--ink)] shadow-sm">
    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--pitch)]">{tr("Your vote · Amateur League 2027", "Tu voto · Liga amateur 2027", "Ton vote · Ligue amateur 2027")}</p>
    <LeagueVoting className="mt-3" />
  </div>;
}

/** One-time, full-screen league question for players a week in. Voting or closing it ends it for good. */
export function LeaguePollPopup() {
  const tr = useTr();
  const qc = useQueryClient();
  const save = useServerFn(saveLeagueVote);
  const close = useServerFn(closeLeaguePoll);
  const q = useLeagueState();
  const [done, setDone] = useState(false);
  const [result, setResult] = useState<{ mine: LeagueChoice; shares: LeagueShare[] } | null>(null);
  const vote = useMutation({
    mutationFn: (choice: LeagueChoice) => save({ data: { choice } }),
    onSuccess: (res, choice) => {
      qc.setQueryData(["league-poll-state"], { show: false, canVote: false, voted: true, homeVisible: false });
      qc.setQueryData(["league-poll-shares"], res.shares);
      qc.invalidateQueries({ queryKey: ["league-poll-totals"] });
      if (res.shares.length > 0) setResult({ mine: choice, shares: res.shares });
      else { setDone(true); toast.success(tr("Thanks, vote saved.", "Gracias, voto guardado.", "Merci, vote enregistré.")); }
    },
    onError: () => toast.error(tr("Vote not saved. Try again.", "No se ha guardado. Inténtalo de nuevo.", "Vote non enregistré. Réessaie.")),
  });
  const dismiss = useMutation({ mutationFn: () => close(), onSuccess: () => qc.invalidateQueries({ queryKey: ["league-poll-state"] }) });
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
  const web = rows.filter((r) => r.source === "web").reduce((sum, r) => sum + Number(r.votes), 0);
  const readContacts = useServerFn(getLeaguePollContacts);
  const contacts = useQuery({ queryKey: ["league-poll-contacts"], queryFn: () => readContacts() });
  const people = contacts.data ?? [];
  return <section className="rounded-2xl border border-[var(--ink)]/15 p-5"><h2 className="text-serif text-xl">{tr("League poll", "Encuesta de la liga", "Sondage de la ligue")} · {total}</h2>{q.isPending ? <p>Loading…</p> : q.isError ? <button onClick={() => q.refetch()}>Retry</button> : <div className="mt-3 space-y-2">{leagueChoices.map((choice) => { const count = rows.filter((r) => r.choice === choice).reduce((s, r) => s + Number(r.votes), 0); return <div key={choice} className="flex justify-between gap-3 text-sm"><span>{leagueChoiceLabel(choice, tr)}</span><span>{count} · {leagueVotePercent(count, total)}%</span></div>; })}</div>}<p className="mt-3 text-xs">{tr(`App ${total - web} · Link ${web}. One vote per player in the app, one per browser on the link.`, `App ${total - web} · Enlace ${web}. Un voto por jugador en la app, uno por navegador en el enlace.`, `App ${total - web} · Lien ${web}. Un vote par joueur dans l’app, un par navigateur sur le lien.`)}</p>
    <h3 className="mt-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--ink)]/75">{tr("Invitation list", "Lista de invitación", "Liste d’invitation")} · {people.length}</h3>
    {contacts.isError ? <p className="mt-2 text-sm">{tr("Could not load the list.", "No se pudo cargar la lista.", "Impossible de charger la liste.")}</p> : people.length === 0 ? <p className="mt-2 text-sm text-[var(--ink)]/80">{tr("Nobody has left a number yet.", "Nadie ha dejado su número todavía.", "Personne n’a encore laissé de numéro.")}</p> : <ul className="mt-2 divide-y divide-[var(--ink)]/10">{people.map((c) => <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2 text-sm">
      <span className="min-w-0"><span className="block truncate font-medium">{c.first_name}</span><span className="block truncate text-xs text-[var(--ink)]/75">{leagueChoices.includes(c.choice as LeagueChoice) ? leagueChoiceLabel(c.choice as LeagueChoice, tr) : ""} · {new Date(c.created_at).toLocaleDateString()}</span></span>
      <a href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="shrink-0 underline">{c.whatsapp}</a>
    </li>)}</ul>}
    <button onClick={() => { q.refetch(); contacts.refetch(); }} className="mt-3 text-xs underline">{tr("Refresh", "Actualizar", "Actualiser")}</button></section>;
}
