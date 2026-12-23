import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { listOpenEvents } from "@/lib/match-events.functions";
import { homeUpcomingMatches } from "@/lib/home-upcoming";
import { useI18n, useTr } from "@/lib/i18n";

export function HomeUpcomingMatches() {
  const tr = useTr();
  const { lang } = useI18n();
  const list = useServerFn(listOpenEvents);
  const q = useQuery({ queryKey: ["open-events", true], queryFn: () => list({ data: { city: null, needs: null, myLocations: true } }), staleTime: 60_000, retry: false });
  const events = homeUpcomingMatches(q.data?.events ?? []);
  if (q.isPending || q.isError || events.length === 0) return null;
  const locale = lang === "es" ? "es-ES" : lang === "fr" ? "fr-FR" : "en-GB";
  return <section aria-label={tr("Upcoming matches", "Próximos partidos", "Matchs à venir")} className="mt-4">
    <h2 className="mb-2 text-serif text-xl text-[var(--ink)]">{tr("Upcoming matches", "Próximos partidos", "Matchs à venir")}</h2>
    <div className="divide-y divide-[var(--ink)]/15 rounded-xl border border-[var(--ink)]/15 bg-white shadow-sm">
      {events.map((ev) => <Link key={ev.id} to="/app/events/$eventId" params={{ eventId: ev.id }} className="block px-4 py-3 text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2">
        <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ink)]/80">{new Date(ev.starts_at).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" })} · {ev.time_tbd ? tr("Time to be confirmed", "Hora por confirmar", "Heure à confirmer") : new Date(ev.starts_at).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}</div>
        <div className="mt-1 text-serif text-lg leading-snug">{ev.club_name || ev.city || tr("Court to be confirmed", "Pista por confirmar", "Terrain à confirmer")}</div>
      </Link>)}
    </div>
  </section>;
}