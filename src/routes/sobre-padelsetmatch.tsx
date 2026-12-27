import { createFileRoute, Link } from "@tanstack/react-router";
import { GuideShell, GuideSection, GuideRows, guideLink } from "@/components/GuideShell";

const TITLE = "Sobre PadelSetMatch · Tu comunidad de pádel";
const DESC = "Encuentra jugadores de pádel en tu barrio y tus clubes. Partidos, entrenadores y Pozos y Americanas. Nacida en La Moraleja, Madrid. Gratis hoy.";
const URL = "https://padelsetmatch.com/sobre-padelsetmatch";

const FEATURES = [
  {
    "term": "Tu comunidad",
    "text": "Conoce jugadores de los barrios y clubes donde juegas."
  },
  {
    "term": "Tu partido",
    "text": "Encuentra un partido o indica cuándo estás libre. Consulta el nivel y estilo de juego antes de organizarlo."
  },
  {
    "term": "Vida de club",
    "text": "Descubre Pozos y Americanas, anuncios de ligas y entrenadores locales con horarios de clases."
  },
  {
    "term": "Gratis hoy",
    "text": "Disponible en iPhone, Android y web, en español, inglés y francés. Pistas, clases y eventos de pago se cobran aparte."
  }
];

export const Route = createFileRoute("/sobre-padelsetmatch")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "es_ES" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [
      { rel: "canonical", href: URL },
      { rel: "alternate", hrefLang: "es-ES", href: URL },
      { rel: "alternate", hrefLang: "en", href: "https://padelsetmatch.com/about" },
    ],
  }),
  component: SobrePage,
});

function SobrePage() {
  return (
    <GuideShell lang="es" eyebrow="Sobre la app" title="PadelSetMatch" accent="Tu comunidad de pádel" lead="Una comunidad de pádel cercana y personal, alrededor de tu barrio y los clubes donde juegas. Para encontrar gente con la que disfrutas jugando, no solo de tu nivel.">
      <GuideSection title="En tu comunidad">
        <GuideRows rows={FEATURES} />
      </GuideSection>
      <GuideSection title="Cerca de ti">
        <p>Nacida en La Moraleja, Madrid, con comunidades en Londres, Miami, Marbella y Dubái. Puedes unirte a varias comunidades o crear la de tu zona.</p>
        <p><Link to="/club/la-moraleja" className={guideLink}>Pádel en La Moraleja</Link></p>
        <p>PadelSetMatch reúne a los jugadores. Para reservar pista, abre los enlaces del club, WhatsApp o Playtomic. Es un servicio independiente, no afiliado a Playtomic.</p>
        <p><Link to="/support" className={guideLink}>Ayuda y consultas para clubes</Link></p>
      </GuideSection>
    </GuideShell>
  );
}
