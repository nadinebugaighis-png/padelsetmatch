import { createFileRoute, Link } from "@tanstack/react-router";
import { GuideShell, GuideSection, GuideRows, GuideQuestions, guideLink } from "@/components/GuideShell";

const TITLE = "Mejores apps sociales de pádel en Madrid: para qué sirve cada una | PadelSetMatch";
const DESC =
  "Guía breve y honesta de las apps que usan los jugadores de pádel en Madrid para encontrar partido: Playtomic, grupos de WhatsApp y PadelSetMatch. Qué hace bien cada una y cómo se combinan.";
const URL = "https://padelsetmatch.com/apps-padel-madrid";

const OPTIONS = [
  { term: "Playtomic", text: "La app que usan la mayoría de los clubes de Madrid para reservar pista. Ideal cuando ya sabes el club y la hora: reservas y pagas la pista ahí, y puedes unirte a partidos abiertos de ese club." },
  { term: "Grupos de WhatsApp", text: "Así se organizan la mayoría de los grupos habituales en Madrid. Funcionan muy bien cuando ya estás dentro. Para quien llega de nuevas lo difícil es que te añadan, y los partidos se pierden en un chat con mucho movimiento." },
  { term: "PadelSetMatch", text: "Una app de comunidad organizada por zonas. Ves a los jugadores que viven o juegan cerca de ti con su nivel, te unes a partidos abiertos y te apuntas a Pozos y Americanas. Es gratis y no cobra pagos." },
];

const CHOOSE = [
  { term: "Te falta pista", text: "Ve a la página de reservas del club o a Playtomic." },
  { term: "Te faltan jugadores", text: "Usa PadelSetMatch para ver quién juega tu nivel en tu zona, o únete al partido abierto del día." },
  { term: "Tienes las dos cosas", text: "Conserva tu grupo de WhatsApp. Nada sustituye a cuatro amigos que ya juegan juntos." },
  { term: "Acabas de llegar", text: "Empieza por un partido abierto a todos los niveles o por un Pozo. Conoces a muchos jugadores en una sola sesión." },
];

const QUESTIONS = [
  { q: "¿PadelSetMatch sustituye a Playtomic?", a: "No. Hace un trabajo distinto. PadelSetMatch sirve para encontrar a la gente y, en los clubes conocidos, te enlaza fuera para reservar la pista. Quien organiza también puede pegar el enlace de un partido de Playtomic para que sus amigos lo vean y se unan en Playtomic." },
  { q: "¿Qué app es mejor para conocer jugadores nuevos en Madrid?", a: "Depende de lo que te falte. Si tienes club pero no un grupo habitual, una app organizada por barrios, como PadelSetMatch, es el camino más directo para conocer jugadores cerca de ti." },
  { q: "¿Los niveles son iguales en todas las apps?", a: "PadelSetMatch usa la escala de 0 a 7 y las palabras que ya conocen los jugadores en España. En PadelSetMatch el número lo elige cada jugador y nunca se calcula a partir de resultados." },
  { q: "¿Quién ha escrito esta guía?", a: "El equipo de PadelSetMatch, así que léela teniéndolo en cuenta. PadelSetMatch es independiente y no está afiliada a Playtomic ni a WhatsApp." },
];

export const Route = createFileRoute("/apps-padel-madrid")({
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
      { rel: "alternate", hrefLang: "en", href: "https://padelsetmatch.com/padel-apps-madrid" },
    ],
  }),
  component: AppsPadelMadridPage,
});

function AppsPadelMadridPage() {
  return (
    <GuideShell
      lang="es"
      eyebrow="Guía de Madrid"
      title="Las mejores apps sociales de pádel en Madrid"
      accent="Para qué sirve cada una"
      lead="En Madrid casi todos los jugadores usan más de una herramienta: una para reservar la pista y otra para encontrar a la gente. Esta guía breve explica qué hace bien cada una, para que elijas según lo que te falte."
    >
      <GuideSection title="Las tres formas de organizar un partido en Madrid">
        <GuideRows rows={OPTIONS} />
      </GuideSection>

      <GuideSection title="Cuál usar y cuándo">
        <GuideRows rows={CHOOSE} />
      </GuideSection>

      <GuideSection title="Dónde encaja PadelSetMatch">
        <p>
          PadelSetMatch se organiza por comunidades, no por clubes. En Madrid son La Moraleja, y Salamanca y
          Chamberí, y cualquier jugador puede abrir la comunidad de otra zona. Dentro de tu comunidad ves solo
          los jugadores, los partidos abiertos, los eventos sociales y los entrenadores de esa zona.
        </p>
        <p>
          Lee la descripción completa en <Link to="/sobre-padelsetmatch" className={guideLink}>Sobre la app</Link>,
          o ve directamente a{" "}
          <Link to="/buscar-jugadores-padel-madrid" className={guideLink}>buscar jugadores de pádel en Madrid</Link>.
        </p>
      </GuideSection>

      <GuideSection title="Preguntas frecuentes">
        <GuideQuestions items={QUESTIONS} />
      </GuideSection>
    </GuideShell>
  );
}
