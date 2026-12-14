import { createFileRoute, Link } from "@tanstack/react-router";
import { GuideShell, GuideSection, GuideRows, GuideQuestions, guideLink } from "@/components/GuideShell";

const TITLE = "Buscar jugadores de pádel en Madrid · Partidos abiertos | PadelSetMatch";
const DESC =
  "¿Buscas jugadores o compañeros de pádel en Madrid? Mira quién juega tu nivel en La Moraleja, Salamanca y Chamberí, únete a un partido abierto con plaza libre u organiza el tuyo. Gratis.";
const URL = "https://padelsetmatch.com/buscar-jugadores-padel-madrid";

const STEPS = [
  { term: "1. Elige tu zona", text: "Escoge la comunidad de Madrid donde vives o juegas. Ves los jugadores y partidos de esa zona, no de toda la ciudad." },
  { term: "2. Pon tu nivel", text: "Elige tu número en la escala de 0 a 7 que ya usan los clubes de Madrid. Aparece en cada ficha y en cada partido, para que valores el partido antes de unirte." },
  { term: "3. Ocupa una plaza", text: "Los partidos abiertos muestran el día, la hora, el club y quién está ya dentro. Con un toque te quedas la plaza y entras al chat del partido." },
  { term: "4. U organiza el tuyo", text: "Publica un partido con dónde, cuándo y nivel, e invita a jugadores de tu zona para completarlo." },
];

const AREAS = [
  { term: "La Moraleja", text: "Incluye también El Soto, El Encinar, Arroyo de la Vega y La Solana. Aquí empezó PadelSetMatch." },
  { term: "Salamanca y Chamberí", text: "Una sola comunidad para los dos barrios vecinos del centro." },
  { term: "Resto de Madrid", text: "Al registrarte puedes añadir tu propia zona, por ejemplo Pozuelo, Las Rozas o Chamartín. Tú abres esa comunidad y los demás se unen a ti." },
];

const QUESTIONS = [
  { q: "Acabo de llegar a Madrid y no conozco a nadie que juegue. ¿Por dónde empiezo?", a: "Únete a la comunidad de tu zona y mira el partido abierto del día. Es para todos los niveles y no tiene grupo fijo, así que es el primer partido más fácil. También puedes decir cuándo estás libre en la pestaña Disponibles y ver quién más lo está." },
  { q: "¿Me falta un cuarto jugador para hoy?", a: "Publica el partido con la plaza libre. Lo verán los jugadores de tu zona y cualquiera de tu nivel puede ocuparla con un toque." },
  { q: "Solo estoy unos días en Madrid. ¿Puedo jugar?", a: "Sí. Puedes ver los partidos abiertos de Madrid sin cuenta y ocupar una plaza libre como invitado." },
  { q: "¿Cómo sé si el nivel me encaja?", a: "Cada partido indica su nivel y muestra el número de nivel de cada jugador que ya está dentro. El nivel lo elige cada jugador, así que mira la alineación antes de unirte." },
  { q: "¿Quién reserva la pista?", a: "Quien organiza. Para los clubes conocidos de Madrid, la app le da un enlace directo a la página de reservas del club, a su ficha en Playtomic o a su WhatsApp. Algunos partidos se juegan en pistas privadas de urbanización, que el organizador marca como pista gratis." },
  { q: "¿Cuesta algo?", a: "La app es gratis. Solo compartes el coste de la pista cuando el partido es en un club que cobra." },
];

export const Route = createFileRoute("/buscar-jugadores-padel-madrid")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "article" },
      { property: "og:locale", content: "es_ES" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [
      { rel: "canonical", href: URL },
      { rel: "alternate", hrefLang: "es-ES", href: URL },
      { rel: "alternate", hrefLang: "en", href: "https://padelsetmatch.com/find-padel-partners-madrid" },
    ],
  }),
  component: BuscarJugadoresMadridPage,
});

function BuscarJugadoresMadridPage() {
  return (
    <GuideShell
      lang="es"
      eyebrow="Madrid"
      title="Buscar jugadores de pádel en Madrid"
      accent="Jugadores y partidos abiertos en tu zona"
      lead="En Madrid casi nunca falta pista. Falta el cuarto jugador. PadelSetMatch te enseña quién juega cerca de ti, a qué nivel y cuándo, para que el partido salga sin perseguir un grupo de WhatsApp."
    >
      <GuideSection title="Cómo funciona">
        <GuideRows rows={STEPS} />
      </GuideSection>

      <GuideSection title="Comunidades de Madrid">
        <GuideRows rows={AREAS} />
        <p>
          ¿Juegas en el norte? Mira la página del{" "}
          <Link to="/club/la-moraleja" className={guideLink}>Club de Pádel La Moraleja</Link>.
        </p>
      </GuideSection>

      <GuideSection title="Formas de jugar">
        <p>
          <strong className="font-semibold text-[var(--ink)]">Partidos abiertos.</strong> Los organizan los
          jugadores, con plazas libres para cualquiera de la zona. Cada comunidad tiene además un partido
          abierto a todos los niveles cada día.
        </p>
        <p>
          <strong className="font-semibold text-[var(--ink)]">Pozos y Americanas.</strong> Eventos sociales en
          los que rotas de pista y conoces a muchos jugadores en una tarde. Los organizadores los anuncian y te
          apuntas en la app.
        </p>
        <p>
          <strong className="font-semibold text-[var(--ink)]">Clases.</strong> Entrenadores de tu ciudad
          publican horas libres para clases particulares o en grupo reducido.
        </p>
        <p>
          Los partidos de hoy están en{" "}
          <Link to="/play/madrid" className={guideLink}>partidos abiertos en Madrid</Link>. Y si buscas jugar
          cerca de casa, lee <Link to="/padel-cerca-de-mi" className={guideLink}>pádel cerca de mí</Link>.
        </p>
      </GuideSection>

      <GuideSection title="Preguntas frecuentes">
        <GuideQuestions items={QUESTIONS} />
      </GuideSection>

      <GuideSection title="Sigue leyendo">
        <p>
          <Link to="/apps-padel-madrid" className={guideLink}>Apps sociales de pádel en Madrid</Link> y para qué
          sirve cada una. O lee <Link to="/sobre-padelsetmatch" className={guideLink}>qué es PadelSetMatch</Link>{" "}
          y en qué se diferencia de Playtomic.
        </p>
      </GuideSection>
    </GuideShell>
  );
}
