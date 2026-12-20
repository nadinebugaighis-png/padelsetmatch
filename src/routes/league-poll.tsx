import { createFileRoute, Link } from "@tanstack/react-router";
import { LangSwitch, useTr } from "@/lib/i18n";
import invitation from "@/assets/league-invitation-2027.jpg.asset.json";

const SHARE_IMAGE = `https://padelsetmatch.com${invitation.url}`;
const TITLE = "La primera liga amateur · Ladies de La Moraleja · 2027";
const DESCRIPTION = "¿Te apuntas? Un partido a la semana. Tres meses. Una gran final. Descubre la propuesta en PadelSetMatch.";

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
  component: LeaguePollPage,
});

function LeaguePollPage() {
  const tr = useTr();
  return (
    <main className="min-h-screen bg-paper px-5 py-8 text-ink sm:px-10">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex justify-end"><LangSwitch /></div>
        <img src={invitation.url} width={1200} height={630} fetchPriority="high" alt="La primera liga amateur · Ladies · La Moraleja · 2027" className="h-auto w-full" />
        <div className="mx-auto max-w-md pb-10 pt-10 text-center">
        <h1 className="text-serif text-[38px] leading-tight">{tr("Ladies of La Moraleja, shall we play?", "Ladies de La Moraleja, ¿jugamos?", "Ladies de La Moraleja, on joue ?")}</h1>
        <p className="mt-5 text-[15px] leading-relaxed">
          {tr("Fixed pair or rotating partners? Tell us in the app.", "¿Pareja fija o compañeros rotativos? Cuéntanos en la app.", "Partenaire fixe ou partenaires tournants ? Dis-le-nous dans l’app.")}
        </p>
        <Link to="/download" className="mt-7 flex h-12 items-center justify-center rounded-full bg-ink text-[12px] font-semibold uppercase tracking-[0.18em] text-paper">
          {tr("Discover PadelSetMatch", "Descubre PadelSetMatch", "Découvre PadelSetMatch")}
        </Link>
        <p className="mt-5 text-xs leading-relaxed text-ink/70">{tr("Proposed venue and dates. Interest only, not registration.", "Sede y fechas por confirmar. Consulta de interés, no inscripción.", "Lieu et dates à confirmer. Sondage d’intérêt, pas une inscription.")}</p>
        </div>
      </div>
    </main>
  );
}
