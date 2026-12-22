import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { LangSwitch, useTr } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { LeagueShares } from "@/components/LeaguePoll";
import { LeagueWebVote } from "@/components/LeagueWebVote";
import type { LeagueChoice } from "@/lib/league-poll";
import { getLeaguePollShares } from "@/lib/league-poll.functions";
import invitation from "@/assets/league-invitation-2027.jpg.asset.json";

const SHARE_IMAGE = `https://padelsetmatch.com${invitation.url}`;
const TITLE = "La primera liga amateur · Ladies de La Moraleja · 2027";
const DESCRIPTION = "¿Te apuntas? Un partido a la semana. Tres meses. Una gran final. Vota con un toque, sin registro.";

const sharesQuery = queryOptions({ queryKey: ["league-poll-shares"], queryFn: () => getLeaguePollShares(), staleTime: 60_000 });

export const Route = createFileRoute("/league-poll")({
  head: () => ({ meta: [
    { title: TITLE },
    { name: "description", content: DESCRIPTION },
    { property: "og:title", content: TITLE },
    { property: "og:description", content: DESCRIPTION },
    { property: "og:type", content: "website" },
    { property: "og:url", content: "https://padelsetmatch.com/league-poll" },
    { property: "og:site_name", content: "PadelSetMatch" },
    { property: "og:image", content: SHARE_IMAGE },
    { property: "og:image:secure_url", content: SHARE_IMAGE },
    { property: "og:image:type", content: "image/jpeg" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: "La primera liga amateur · Ladies · La Moraleja · 2027" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: TITLE },
    { name: "twitter:description", content: DESCRIPTION },
    { name: "twitter:image", content: SHARE_IMAGE },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(sharesQuery),
  errorComponent: () => <main className="min-h-screen bg-paper p-8 text-center text-ink"><Link to="/league-poll" reloadDocument className="underline">Reload</Link></main>,
  notFoundComponent: () => <main className="min-h-screen bg-paper p-8 text-center text-ink"><Link to="/" className="underline">PadelSetMatch</Link></main>,
  component: LeaguePollPage,
});

function LeaguePollPage() {
  const tr = useTr();
  const { data: shares } = useSuspenseQuery(sharesQuery);
  // A signed-in player who lands here gets a way straight back into the app.
  const [member, setMember] = useState(false);
  const [mine, setMine] = useState<LeagueChoice | undefined>(undefined);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setMember(!!data.session)).catch(() => {});
  }, []);
  return (
    <main className="min-h-screen bg-paper px-5 py-8 text-ink sm:px-10">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between gap-3">
          {member ? (
            <Link to="/app/competitions" className="-ml-2 flex h-11 items-center gap-2 px-2 text-[13px]">
              <ArrowLeft className="size-5" strokeWidth={1.5} />{tr("Back to the app", "Volver a la app", "Retour à l’app")}
            </Link>
          ) : <span />}
          <LangSwitch />
        </div>
        <img src={invitation.url} width={1200} height={630} fetchPriority="high" alt="La primera liga amateur · Ladies · La Moraleja · 2027" className="h-auto w-full" />
        <div className="mx-auto max-w-md pb-10 pt-10 text-center">
        <h1 className="text-serif text-[38px] leading-tight">{tr("Ladies of La Moraleja, shall we play?", "Ladies de La Moraleja, ¿jugamos?", "Ladies de La Moraleja, on joue ?")}</h1>
        <p className="mt-5 text-[15px] leading-relaxed">
          {member
            ? tr("Fixed pair or rotating partners? Tell us in the app.", "¿Pareja fija o compañeros rotativos? Cuéntanos en la app.", "Partenaire fixe ou partenaires tournants ? Dis-le-nous dans l’app.")
            : tr("One match a week for three months, with a final to close. Fixed pair or rotating partners?", "Un partido a la semana durante tres meses, con una final de cierre. ¿Pareja fija o compañeros rotativos?", "Un match par semaine pendant trois mois, avec une finale pour conclure. Partenaire fixe ou partenaires tournants ?")}
        </p>
        {!member && <LeagueWebVote onChoice={setMine} />}
        {shares.length > 0 && (
          <section className="mt-9 border-t border-ink/15 pt-7">
            <h2 className="text-[10px] uppercase tracking-[0.22em] text-ink/75">{tr("How players are voting", "Así votan las jugadoras", "Le vote des joueuses")}</h2>
            <LeagueShares shares={shares} mine={member ? undefined : mine} className="mt-5" />
          </section>
        )}
        {member ? (
          <Link to="/app/competitions" className="mt-9 flex h-12 items-center justify-center rounded-full bg-ink text-[12px] font-semibold uppercase tracking-[0.18em] text-paper">
            {tr("Back to the app", "Volver a la app", "Retour à l’app")}
          </Link>
        ) : (
          <Link to="/download" className="mt-9 flex h-12 items-center justify-center rounded-full border border-ink/40 text-[12px] font-semibold uppercase tracking-[0.18em] text-ink">
            {tr("Discover PadelSetMatch", "Descubre PadelSetMatch", "Découvre PadelSetMatch")}
          </Link>
        )}
        <p className="mt-5 text-xs leading-relaxed text-ink/70">{tr("Proposed venue and dates. Interest only, not registration.", "Sede y fechas por confirmar. Consulta de interés, no inscripción.", "Lieu et dates à confirmer. Sondage d’intérêt, pas une inscription.")}</p>
        </div>
      </div>
    </main>
  );
}
