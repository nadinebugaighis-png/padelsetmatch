import { createFileRoute } from "@tanstack/react-router";
import { GuideShell, GuideSection, GuideRows } from "@/components/GuideShell";

const TITLE = "Pistas de pádel gratis cerca de ti · PadelSetMatch";
const DESC = "Encuentra partidos con pista gratis en PadelSetMatch. Conecta con jugadores de tu comunidad y confirma las condiciones de acceso con el anfitrión.";
const URL = "https://padelsetmatch.com/pistas-de-padel-gratis";
const ROWS = [
  {
    "term": "Busca un partido",
    "text": "Únete a tu comunidad y busca un partido con «Pista gratis». Una pista privada no es automáticamente gratuita."
  },
  {
    "term": "Confirma el acceso",
    "text": "Pregunta al anfitrión por el acceso de invitados y las condiciones antes de ir. La etiqueta la pone el anfitrión; no es una garantía de PadelSetMatch."
  },
  {
    "term": "Otras pistas",
    "text": "Consulta precios y disponibilidad con tu ayuntamiento o club. Una tarifa reducida no equivale a una pista gratis."
  }
];

export const Route = createFileRoute("/pistas-de-padel-gratis")({
  head: () => ({
    meta: [{ title: TITLE }, { name: "description", content: DESC }, { property: "og:title", content: TITLE }, { property: "og:description", content: DESC }, { property: "og:type", content: "article" }, { property: "og:url", content: URL }, { name: "twitter:card", content: "summary" }],
    links: [{ rel: "canonical", href: URL }, { rel: "alternate", hrefLang: "es", href: URL }, { rel: "alternate", hrefLang: "en", href: "https://padelsetmatch.com/free-padel-courts" }],
  }),
  component: FreeCourtsPage,
});

function FreeCourtsPage() {
  return (
    <GuideShell lang="es" eyebrow="Guía" title="Pistas de pádel gratis" accent="Cerca de ti" lead="Algunos jugadores tienen acceso a pistas de urbanización o privadas y buscan con quién jugar. En PadelSetMatch, busca partidos marcados «Pista gratis» por quien los organiza.">
      <GuideSection title="Antes de jugar"><GuideRows rows={ROWS} /></GuideSection>
    </GuideShell>
  );
}
