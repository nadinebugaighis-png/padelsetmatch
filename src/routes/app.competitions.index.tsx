import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import leagueCourt from "@/assets/league-court-sketch.webp.asset.json";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPosterUrls } from "@/lib/competitions.functions";
import { Plus, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useTr, useI18n } from "@/lib/i18n";
import { canRegisterInApp, competitionPhase, competitionSignupsClosed, formatLabel } from "@/lib/competitions";
import { useCompetitionUnread } from "@/lib/use-competition-unread";
import { ArrowLeft } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { LeagueShares } from "@/components/LeaguePoll";
import { getLeaguePollShares } from "@/lib/league-poll.functions";

export const Route = createFileRoute("/app/competitions/")({
  head: () => ({ meta: [
    { title: "Pozos & Americanas | PadelSetMatch" },
    { name: "description", content: "Pozos and americanas organised by players and clubs. Sign up in one tap." },
    { property: "og:title", content: "Pozos & Americanas | PadelSetMatch" },
    { property: "og:description", content: "Pozos and americanas organised by players and clubs." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CompetitionsPage,
});

export type CompetitionRow = {
  id: string; title: string; format: string; club_name: string; city: string | null;
  starts_at: string; ends_at: string | null; capacity: number; poster_url: string | null; hosted: boolean; in_app_signup?: boolean;
  signup_closed_at: string | null;
  competition_entries: { count: number }[];
};

function CompetitionsPage() {
  const tr = useTr();
  const { lang } = useI18n();
  const navigate = useNavigate();
  const posterUrls = useServerFn(getPosterUrls);
  const { markViewed } = useCompetitionUnread();
  const [leagueOpen, setLeagueOpen] = useState(false);
  const readShares = useServerFn(getLeaguePollShares);
  const shares = useQuery({ queryKey: ["league-poll-shares"], queryFn: () => readShares(), enabled: leagueOpen, staleTime: 60_000 });
  const { data = [], isLoading } = useQuery({
    queryKey: ["competitions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("competitions")
        .select("id,title,format,club_name,city,starts_at,ends_at,capacity,poster_path,hosted,in_app_signup,signup_closed_at")
        .order("starts_at", { ascending: true })
        .limit(100);
      if (error) throw error;
      const rows = (data ?? []) as unknown as (Omit<CompetitionRow, "competition_entries" | "poster_url"> & { poster_path: string | null })[];
      // Sign-up names are private; counts come from a count-only lookup.
      const { data: counts } = rows.length
        ? await supabase.rpc("competition_entry_counts", { _ids: rows.map((r) => r.id) })
        : { data: [] as { competition_id: string; entries: number }[] };
      const byComp = new Map((counts ?? []).map((c) => [c.competition_id, c.entries]));
      // Posters are private files shown through links that expire after an hour.
      const withPoster = rows.filter((r) => r.poster_path).map((r) => r.id);
      const posters = withPoster.length ? await posterUrls({ data: { ids: withPoster } }).catch(() => ({} as Record<string, string>)) : {};
      return rows.map(({ poster_path: _p, ...r }) => ({ ...r, poster_url: posters[r.id] ?? null, competition_entries: [{ count: byComp.get(r.id) ?? 0 }] })) as CompetitionRow[];
    },
  });
  const live = data.filter((c) => competitionPhase(c.starts_at, c.ends_at) === "live");
  const upcoming = data.filter((c) => competitionPhase(c.starts_at, c.ends_at) === "upcoming");
  const past = data.filter((c) => competitionPhase(c.starts_at, c.ends_at) === "past").reverse().slice(0, 8);
  const locale = lang === "es" ? "es" : lang === "fr" ? "fr" : "en-GB";
  const nothing = tr("Nothing scheduled yet", "Aún no hay nada programado", "Rien de prévu pour l'instant");
  useEffect(() => {
    if (isLoading || data.length === 0) return;
    // Wait for the loaded list to render, never clear merely on a tab click.
    const frame = requestAnimationFrame(() => markViewed(data));
    return () => cancelAnimationFrame(frame);
  }, [data, isLoading, markViewed]);

  return (
    <div className="programme-page min-h-[calc(100vh-4rem)]">
      <div className="max-w-md sm:max-w-2xl lg:max-w-4xl mx-auto pt-2 pb-32">
        {/* Same heading and tabs as the Matches page, with Competitions selected. */}
        <div className="px-4 sm:px-6 lg:px-10 pt-1 sm:pt-2">
          <h1 className="text-serif text-[28px] sm:text-5xl leading-none tracking-normal text-foreground pt-1">
            {tr("Matches", "Partidos", "Matchs")}
          </h1>
          <div className="mt-4 mb-1 -mx-4 sm:mx-0 px-4 sm:px-0 border-b border-border">
            <div role="tablist" aria-label={tr("Matches", "Partidos", "Matchs")} className="flex min-w-0 gap-2 sm:gap-7">
              <Button role="tab" aria-selected={false} variant="ghost" onClick={() => navigate({ to: "/app/events" })}
                className="h-12 sm:h-10 min-w-0 flex-1 sm:flex-none whitespace-normal leading-tight rounded-none px-0 text-[13px] sm:text-[15px] font-normal shadow-none border-b-[1.5px] -mb-px border-transparent text-muted-foreground hover:bg-transparent">
                {tr("Find a match", "Buscar partido", "Trouver un match")}
              </Button>
              <Button role="tab" aria-selected={false} variant="ghost"
                onClick={() => { try { sessionStorage.setItem("psm-matches-tab", "mine"); } catch { /* ignore */ } navigate({ to: "/app/events" }); }}
                className="h-12 sm:h-10 min-w-0 flex-1 sm:flex-none whitespace-normal leading-tight rounded-none px-0 text-[13px] sm:text-[15px] font-normal shadow-none border-b-[1.5px] -mb-px border-transparent text-muted-foreground hover:bg-transparent">
                {tr("My matches", "Mis partidos", "Mes matchs")}
              </Button>
              <Button role="tab" aria-selected variant="ghost"
                className="h-12 sm:h-10 min-w-0 flex-1 sm:flex-none whitespace-normal leading-tight rounded-none px-0 text-[13px] sm:text-[15px] font-normal shadow-none border-b-[1.5px] -mb-px border-primary text-primary hover:bg-transparent">
                {tr("Pozos & Americanas", "Pozos y Americanas", "Pozos et Americanas")}
              </Button>
            </div>
          </div>
        </div>

        <div className="px-4 sm:px-6 lg:px-10 pt-4">
          <section aria-label={tr("Amateur League 2027", "Liga amateur 2027", "Ligue amateur 2027")} className="league-announcement relative mb-7 overflow-hidden px-6 pb-7 pt-6 sm:px-10 sm:pb-9 sm:pt-8">
            <div className="flex items-start justify-between gap-3 text-[var(--paper)]">
              <span className="text-serif text-[15px] leading-none tracking-[0.02em]">PadelSetMatch</span>
              <span className="text-right text-[10px] leading-[1.35] tracking-[0.04em] text-[var(--paper)]/90">{tr("Season I", "Temporada I", "Saison I")}<br />2027</span>
            </div>
            <div className="mt-8 text-center sm:mt-10">
              <p className="text-serif text-[17px] italic leading-none text-[var(--gold)]">{tr("The first", "La primera", "La première")}</p>
              <h2 className="mt-3 whitespace-nowrap text-serif text-[clamp(26px,7.4vw,54px)] font-normal uppercase leading-none tracking-[0.07em] text-[var(--gold)]">{tr("Amateur League", "Liga amateur", "Ligue amateur")}</h2>
              <p className="mt-4 text-[10px] uppercase tracking-[0.42em] text-[var(--paper)]/90">La Moraleja</p>
            </div>
            <img src={leagueCourt.url} alt="" width={1100} height={557} loading="lazy" decoding="async" className="mx-auto mt-6 block h-auto w-full max-w-[560px] opacity-95 sm:mt-8" />
            <div className="mt-6 sm:mt-8">
              <p className="text-serif text-[46px] font-normal leading-none tracking-[0.04em] text-[var(--paper)] sm:text-[60px]">2027</p>
              <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--gold)]">{tr("Format", "Formato", "Format")}</p>
              <p className="mt-2 text-[12px] uppercase leading-[1.7] tracking-[0.08em] text-[var(--paper)]/90">{tr("One match a week · Three months · One great final", "Un partido a la semana · Tres meses · Una gran final", "Un match par semaine · Trois mois · Une grande finale")}</p>
            </div>
            <div className="mt-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
              <button type="button" onClick={() => setLeagueOpen(true)} className="inline-flex min-h-11 items-center justify-center bg-[var(--gold)] px-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink)] transition-colors hover:bg-[var(--paper)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--paper)]">
                {tr("Discover the league", "Descubre la liga", "Découvrir la ligue")}
              </button>
              <p className="text-[10px] leading-[1.5] text-[var(--paper)]/80 sm:text-right">{tr("In planning", "En proyecto", "En projet")}<br />{tr("Dates and venue to be confirmed", "Fechas y sede por confirmar", "Dates et lieu à confirmer")}</p>
            </div>
          </section>
          <Dialog open={leagueOpen} onOpenChange={setLeagueOpen}>
            <DialogContent
              onOpenAutoFocus={(e) => e.preventDefault()}
              className="left-0 top-0 block h-dvh w-screen max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none border-0 bg-[var(--paper)] p-0 text-[var(--ink)] sm:rounded-none [&>button:last-child]:hidden"
            >
              <div className="mx-auto flex min-h-full max-w-md flex-col px-6 pb-10 pt-[calc(env(safe-area-inset-top)_+_1rem)]">
                <DialogClose className="-ml-2 flex h-11 items-center gap-2 self-start px-2 text-[13px] text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2">
                  <ArrowLeft className="size-5" strokeWidth={1.5} />{tr("Back", "Volver", "Retour")}
                </DialogClose>
                <div className="my-auto py-6">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--ink)]/75">{tr("Coming soon · La Moraleja", "Próximamente · La Moraleja", "Bientôt · La Moraleja")}</p>
                  <DialogTitle className="mt-3 text-serif text-[40px] font-normal leading-[1.05] tracking-normal">{tr("Amateur League 2027", "Liga amateur 2027", "Ligue amateur 2027")}</DialogTitle>
                  <div aria-hidden="true" className="mt-5 h-px w-12 bg-[var(--gold)]" />
                  <DialogDescription className="mt-5 text-[15px] leading-relaxed text-[var(--ink)]/85">
                    {tr(
                      "One match a week for three months, then a great final and a party to close. Fixed pair or rotating partners: the players decide.",
                      "Un partido a la semana durante tres meses, y una gran final con fiesta de cierre. Pareja fija o compañeros rotativos: lo deciden los jugadores.",
                      "Un match par semaine pendant trois mois, puis une grande finale et une fête. Partenaire fixe ou partenaires tournants : les joueurs décident.",
                    )}
                  </DialogDescription>
                  {shares.data && shares.data.length > 0 && (
                    <section className="mt-8 border-t border-[var(--ink)]/15 pt-6">
                      <h3 className="text-[10px] uppercase tracking-[0.22em] text-[var(--ink)]/75">{tr("How players are voting", "Así votan los jugadores", "Le vote des joueurs")}</h3>
                      <LeagueShares shares={shares.data} className="mt-5" />
                    </section>
                  )}
                  <DialogClose className="mt-9 flex h-12 w-full items-center justify-center rounded-full bg-[var(--ink)] text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--paper)] focus-visible:outline-2 focus-visible:outline-offset-2">
                    {tr("Back to Pozos & Americanas", "Volver a Pozos y Americanas", "Retour à Pozos et Americanas")}
                  </DialogClose>
                  <p className="mt-5 text-center text-xs leading-relaxed text-[var(--ink)]/70">{tr("In planning. Dates and venue to be confirmed.", "En proyecto. Fechas y sede por confirmar.", "En projet. Dates et lieu à confirmer.")}</p>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <div className="-mt-1 mb-5 flex justify-end">
            <Button variant="outline" onClick={() => navigate({ to: "/app/competitions/new" })}
              className="h-auto min-h-9 max-w-full gap-1.5 whitespace-normal px-3.5 py-2 text-[13px] font-medium">
              <Plus className="size-4" strokeWidth={1.75} />{tr("Organise a pozo or americana", "Organizar pozo o americana", "Organiser un pozo ou une americana")}
            </Button>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-2 gap-4">
              {[0, 1].map((i) => <div key={i} className="aspect-[4/5] rounded-[22px] bg-[var(--ink)]/[0.06] animate-pulse" />)}
            </div>
          ) : (
            <>
              <Section title={tr("Happening now", "En curso", "En cours")} items={live} live empty={tr("Nothing happening right now", "Nada en curso ahora mismo", "Rien en cours pour l'instant")} locale={locale} tr={tr} />
              <Section title={tr("Upcoming", "Próximos", "À venir")} items={upcoming} empty={nothing} locale={locale} tr={tr} />
              <div className="mt-2 border-t border-[var(--ink)]/16 pt-6">
                <h2 className="text-serif text-[20px] sm:text-[24px] leading-tight text-[var(--ink)]">{tr("Past pozos & americanas", "Pozos y americanas pasados", "Pozos et americanas passés")}</h2>
                {past.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 lg:grid-cols-3 items-start gap-x-4 gap-y-6 opacity-75">
                    {past.map((c) => <PosterCard key={c.id} c={c} past locale={locale} tr={tr} />)}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

    </div>
  );
}

function Section({ title, items, live, empty, locale, tr }: { title: string; items: CompetitionRow[]; live?: boolean; empty: string; locale: string; tr: ReturnType<typeof useTr> }) {
  return (
    <section className="mb-8">
      <h2 className="text-serif text-[20px] sm:text-[24px] leading-tight text-[var(--ink)]">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-4 text-[15px] text-[var(--ink)]/76">{empty}</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 lg:grid-cols-3 items-start gap-x-4 gap-y-6">
          {items.map((c) => <PosterCard key={c.id} c={c} live={live} locale={locale} tr={tr} />)}
        </div>
      )}
    </section>
  );
}

function PosterCard({ c, live, past, locale, tr }: { c: CompetitionRow; live?: boolean; past?: boolean; locale: string; tr: ReturnType<typeof useTr> }) {
  const joined = c.competition_entries?.[0]?.count ?? 0;
  const start = new Date(c.starts_at);
  const end = c.ends_at ? new Date(c.ends_at) : null;
  const fmt = (d: Date) => d.toLocaleDateString(locale, { day: "numeric", month: "short" });
  const multiDay = !!end && fmt(end) !== fmt(start);
  const dates = live && !multiDay
    ? `${tr("Since", "Desde", "Depuis")} ${fmt(start)} · ${c.club_name}`
    : multiDay ? `${fmt(start)} – ${fmt(end!)}` : `${fmt(start)} · ${c.club_name}`;
  const hosted = canRegisterInApp(c);
  const closed = competitionSignupsClosed(c);
  const count = !hosted
    ? formatLabel(c.format, tr)
    : past
    ? tr(`${joined} played`, `${joined} jugaron`, `${joined} ont joué`)
    : tr(`${joined} of ${c.capacity} signed up`, `${joined} de ${c.capacity} apuntados`, `${joined} sur ${c.capacity} inscrits`);
  return (
    <Link to="/app/competitions/$competitionId" params={{ competitionId: c.id }} className="group block min-w-0">
      {/* Posters show whole, never cropped; only the drawn fallback keeps a fixed shape. */}
      <div className={`relative overflow-hidden rounded-[22px] bg-[var(--ink)] shadow-[0_14px_30px_-18px_rgba(15,62,46,0.6)] ${c.poster_url ? "" : "aspect-[4/5]"}`}>
        {c.poster_url ? (
          <img src={c.poster_url} alt="" className="block h-auto w-full transition-transform duration-500 group-active:scale-[1.02]" loading="lazy" />
        ) : (
          <div className="relative flex h-full flex-col items-center justify-center px-4 pt-4 text-center bg-[radial-gradient(120%_80%_at_50%_0%,color-mix(in_oklab,var(--gold)_22%,transparent),transparent_60%)]">
            <span className="absolute inset-2.5 rounded-[16px] border border-[var(--gold)]/35" />
            <span className="text-[8.5px] uppercase tracking-[0.35em] text-[var(--gold)]">PadelSetMatch</span>
            <span className="mt-3 text-serif italic text-[21px] leading-[1.08] text-[var(--cream)] line-clamp-3">{c.title}</span>
            <span className="mt-3 flex items-center gap-2 text-[var(--gold)]"><span className="h-px w-6 bg-current" /><span className="text-[9px] uppercase tracking-[0.3em]">{formatLabel(c.format, tr)}</span><span className="h-px w-6 bg-current" /></span>
            <span className="mt-3 max-w-full text-[9.5px] uppercase tracking-[0.2em] text-[var(--cream)]/75 truncate">{c.club_name}</span>
            <span className="mt-1 text-serif text-[13px] text-[var(--cream)]">{start.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" })}</span>
          </div>
        )}
        {hosted && (
          <span className="absolute right-3 top-3 rounded-full bg-[var(--ink)]/85 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.18em] text-[var(--gold)] ring-1 ring-[var(--gold)]/40">
            {closed ? tr("Closed", "Cerrado", "Fermé") : tr("Sign up", "Inscripción", "Inscription")}
          </span>
        )}
        {live && (
          <span className="absolute left-3 top-3 rounded-full border border-[var(--ink)]/30 bg-[var(--cream)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--ink)] shadow-sm">
            {tr("Live", "En curso", "En cours")}
          </span>
        )}
      </div>
      <div className="mt-2.5 text-serif text-[18px] leading-snug text-[var(--ink)] line-clamp-2">{c.title}</div>
      <div className="mt-0.5 flex items-center gap-1.5 text-[13.5px] text-[var(--ink)]/76 min-w-0">
        <CalendarDays className="size-3.5 shrink-0" strokeWidth={1.5} /><span className="truncate">{dates}</span>
      </div>
      <div className="mt-0.5 text-[13.5px] text-[var(--pitch)]">{count}</div>
    </Link>
  );
}
