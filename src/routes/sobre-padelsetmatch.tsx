import { createFileRoute, Link } from "@tanstack/react-router";
import { GuideShell, GuideSection, GuideRows, GuideQuestions, guideLink } from "@/components/GuideShell";

const TITLE = "Sobre PadelSetMatch · La app social de pádel de tu zona";
const DESC =
  "PadelSetMatch es una app gratuita para encontrar jugadores y partidos de pádel en tu propia zona. Nació en Madrid y tiene comunidades en Londres, Miami, Marbella y Dubái. Qué hace y en qué se diferencia de Playtomic.";
const URL = "https://padelsetmatch.com/sobre-padelsetmatch";

const FACTS = [
  { term: "Qué es", text: "Una app social de pádel gratuita. Los jugadores ven quién juega en su zona, se unen a partidos abiertos y conocen a la gente con la que van a compartir pista." },
  { term: "Para quién", text: "Jugadores adultos de cualquier nivel, desde las primeras clases hasta competición, que quieren partidos habituales cerca de casa, y quienes acaban de llegar a una ciudad o están de visita." },
  { term: "Dónde", text: "Comunidades en Madrid (La Moraleja, y Salamanca y Chamberí), Londres (Chelsea y Battersea), Miami (Coconut Grove y Brickell), Marbella y Dubái. En cualquier otro lugar, cada jugador puede crear la comunidad de su ciudad o barrio." },
  { term: "Precio", text: "Gratis descargarla y gratis usarla. La app no vende horas de pista ni cobra pagos." },
  { term: "Disponible en", text: "iPhone (App Store), Android (Google Play) y web en padelsetmatch.com." },
  { term: "Idiomas", text: "Español, inglés y francés." },
  { term: "Empresa", text: "Moorish Arches S.L., Madrid, España." },
];

const FEATURES = [
  { term: "Jugadores cerca", text: "Un directorio de los jugadores de tu comunidad con su nivel, el lado en el que juegan y cuándo están libres." },
  { term: "Partidos abiertos", text: "Cualquier jugador puede organizar un partido y cualquiera de la zona puede ocupar una plaza libre. Además, cada comunidad tiene un partido abierto a todos los niveles cada día." },
  { term: "Niveles", text: "Cada jugador elige su propio nivel en la escala habitual de 0 a 7. No se calcula a partir de resultados y no hay categorías de ranking." },
  { term: "Pozos y Americanas", text: "Los organizadores anuncian eventos sociales, los jugadores se apuntan en la app y comparten un chat de grupo." },
  { term: "Entrenadores", text: "Los entrenadores publican horas libres para clases particulares o en grupo reducido y los jugadores las solicitan." },
  { term: "Pistas", text: "Para los clubes conocidos, la app enlaza directamente con la página de reservas del club, su ficha en Playtomic o su WhatsApp." },
];

const VERSUS = [
  { term: "Playtomic", text: "Un servicio de reserva de pistas. Eliges club y hora, pagas la pista y puedes unirte a partidos abiertos de ese club." },
  { term: "PadelSetMatch", text: "Una comunidad de jugadores. Empiezas por la gente de tu zona, acordáis un partido y después reserváis la pista donde mejor os venga a los cuatro." },
  { term: "Juntas", text: "Muchos jugadores usan las dos. Quien organiza puede pegar el enlace de un partido de Playtomic en PadelSetMatch para que sus amigos lo vean y se unan en Playtomic. PadelSetMatch es independiente y no está afiliada a Playtomic." },
];

const QUESTIONS = [
  { q: "¿PadelSetMatch es gratis?", a: "Sí. Descargarla, crear tu perfil, unirte a partidos y escribir a otros jugadores es gratis." },
  { q: "¿Tengo que ser socio de un club?", a: "No. Te unes a la comunidad de la zona donde vives o juegas, no a un club. Los partidos se juegan en clubes abiertos al público, pistas de urbanización y pistas privadas." },
  { q: "¿Puedo reservar y pagar la pista en la app?", a: "No. PadelSetMatch te ayuda a encontrar a los jugadores. Para reservar te lleva a la página del club, a Playtomic o al WhatsApp del club." },
  { q: "¿Cómo se decide el nivel?", a: "Cada jugador elige su número entre 0 y 7, con las mismas palabras que ya usan la mayoría de los clubes en España. Puedes cambiarlo cuando cambie tu juego." },
  { q: "Mi ciudad no aparece. ¿Puedo usarla?", a: "Sí. Al registrarte puedes añadir tu propia ciudad y serás el primer miembro de esa comunidad. Quienes se unan desde el mismo lugar te encontrarán ahí." },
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
    <GuideShell
      lang="es"
      eyebrow="Sobre la app"
      title="PadelSetMatch"
      accent="La app social de pádel de tu zona"
      lead="PadelSetMatch es una app gratuita que ayuda a los jugadores de pádel a encontrar con quién jugar cerca de casa. Nació en La Moraleja, Madrid, y hoy tiene comunidades en Madrid, Londres, Miami, Marbella y Dubái."
    >
      <GuideSection title="En pocas palabras">
        <GuideRows rows={FACTS} />
      </GuideSection>

      <GuideSection title="Qué puedes hacer">
        <GuideRows rows={FEATURES} />
        <p>
          Tienes un recorrido paso a paso en{" "}
          <Link to="/how-it-works" className={guideLink}>Cómo funciona</Link>.
        </p>
      </GuideSection>

      <GuideSection title="En qué se diferencia de Playtomic">
        <p>
          Hacen trabajos distintos. Playtomic responde a "¿dónde y cuándo puedo reservar pista?". PadelSetMatch
          responde a "¿con quién puedo jugar por aquí?".
        </p>
        <GuideRows rows={VERSUS} />
        <p>
          Más detalle en nuestra guía de{" "}
          <Link to="/apps-padel-madrid" className={guideLink}>apps sociales de pádel en Madrid</Link>.
        </p>
      </GuideSection>

      <GuideSection title="Preguntas frecuentes">
        <GuideQuestions items={QUESTIONS} />
      </GuideSection>

      <GuideSection title="Contacto">
        <p>
          Dudas, prensa o clubes: visita la{" "}
          <Link to="/support" className={guideLink}>página de ayuda</Link>. ¿Buscas partido en Madrid? Empieza por{" "}
          <Link to="/buscar-jugadores-padel-madrid" className={guideLink}>buscar jugadores de pádel en Madrid</Link>.
        </p>
      </GuideSection>
    </GuideShell>
  );
}
