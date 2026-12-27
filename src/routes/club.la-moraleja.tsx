import { createFileRoute, Link } from "@tanstack/react-router";
import { GuideShell, GuideSection, GuideRows, guideLink } from "@/components/GuideShell";

const TITLE = "Pádel en La Moraleja · Jugadores y comunidad | PadelSetMatch";
const DESC = "Encuentra jugadores de pádel en La Moraleja, El Soto y El Encinar. Partidos, entrenadores y Pozos y Americanas en tu comunidad de PadelSetMatch.";
export const Route = createFileRoute("/club/la-moraleja")({
  head: () => ({
    meta: [{ title: TITLE }, { name: "description", content: DESC }, { property: "og:title", content: TITLE }, { property: "og:description", content: DESC }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }],
    links: [{ rel: "canonical", href: "https://padelsetmatch.com/club/la-moraleja" }],
  }),
  component: MoralejaPage,
});

function MoralejaPage() {
  return (
    <GuideShell lang="es" eyebrow="Madrid" title="Pádel en La Moraleja" accent="Tu comunidad, cerca de casa" lead="Conoce jugadores de tu zona y de los clubes donde juegas. Encuentra un partido, indica cuándo estás libre y vuelve a jugar con gente que ya conoces.">
      <GuideSection title="Dentro de tu comunidad">
        <GuideRows rows={[
          { term: "Jugadores", text: "Consulta nivel y estilo de juego antes de organizar un partido." },
          { term: "Partidos y clases", text: "Únete a un partido o solicita un horario a un entrenador de tu ciudad." },
          { term: "Pozos y Americanas", text: "Descubre eventos sociales y las novedades de la liga amateur de PadelSetMatch." },
          { term: "Tu zona", text: "La comunidad incluye El Soto, El Encinar, Arroyo de la Vega y La Solana. Puedes elegir también tus clubes al registrarte." },
        ]} />
        <p>Las reservas y sus condiciones se confirman directamente con cada club. Esta es una comunidad de PadelSetMatch, no la web oficial del Club de Pádel La Moraleja.</p>
        <p><Link to="/sobre-padelsetmatch" className={guideLink}>Sobre PadelSetMatch</Link></p>
      </GuideSection>
    </GuideShell>
  );
}
