import { createFileRoute, Link } from "@tanstack/react-router";
import { GuideShell, GuideSection, GuideRows, GuideQuestions, guideLink } from "@/components/GuideShell";

const TITLE = "Find padel partners in Madrid · Players and open games | PadelSetMatch";
const DESC =
  "Looking for padel partners in Madrid? See players of your level in La Moraleja, Salamanca and Chamberí, join an open game with a free place, or host your own. Free, in English and Spanish.";
const URL = "https://padelsetmatch.com/find-padel-partners-madrid";

const STEPS = [
  { term: "1. Choose your area", text: "Pick the Madrid community where you live or play. You see the players and games of that area, not the whole city." },
  { term: "2. Set your level", text: "Choose your own number on the 0 to 7 scale Madrid clubs already use. Every player card and game shows it, so you can judge a game before joining." },
  { term: "3. Take a free place", text: "Open games show the day, the hour, the club and who is already in. One tap takes the place and opens the game chat." },
  { term: "4. Or host your own", text: "Post a game with where, when and level, and invite players from your area to fill it." },
];

const AREAS = [
  { term: "La Moraleja", text: "Also covers El Soto, El Encinar, Arroyo de la Vega and La Solana. This is where PadelSetMatch started." },
  { term: "Salamanca & Chamberí", text: "One community for the two neighbouring central districts." },
  { term: "Elsewhere in Madrid", text: "Choose Other when you sign up and add your own area, such as Pozuelo, Las Rozas or Chamartín. You start that community and others join you there." },
];

const QUESTIONS = [
  { q: "I am new to Madrid and do not know anyone who plays. Where do I start?", a: "Join the community for your area and look at the daily open game. It is open to every level and has no fixed group, so it is the easiest first game. You can also say when you are free on the Who's free page and see who else is." },
  { q: "I do not speak Spanish. Is that a problem?", a: "No. The app works in English, Spanish and French, and players can list the languages they speak on their profile." },
  { q: "I am only visiting Madrid for a few days. Can I join a game?", a: "Yes. You can look at open games in Madrid without an account and take a free place as a guest." },
  { q: "How do I know the level will suit me?", a: "Each game states its level and shows the level number of every player already in it. Levels are chosen by the players themselves, so read the line-up before you join." },
  { q: "Who books the court?", a: "The host. For known Madrid clubs the app gives the host a direct link to the club's booking page, Playtomic listing or WhatsApp. Some games are on private community courts, which the host marks as a free court." },
  { q: "Does it cost anything?", a: "The app is free. You only share the cost of the court when the game is at a club that charges." },
];

export const Route = createFileRoute("/find-padel-partners-madrid")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [
      { rel: "canonical", href: URL },
      { rel: "alternate", hrefLang: "en", href: URL },
      { rel: "alternate", hrefLang: "es-ES", href: "https://padelsetmatch.com/buscar-jugadores-padel-madrid" },
    ],
  }),
  component: FindPartnersMadridPage,
});

function FindPartnersMadridPage() {
  return (
    <GuideShell
      eyebrow="Madrid"
      title="Find padel partners in Madrid"
      accent="Players and open games in your own area"
      lead="In Madrid the court is rarely the hard part. The fourth player is. PadelSetMatch shows you who plays near you, at what level and when, so a game comes together without chasing a WhatsApp group."
    >
      <GuideSection title="How it works">
        <GuideRows rows={STEPS} />
      </GuideSection>

      <GuideSection title="Madrid communities">
        <GuideRows rows={AREAS} />
        <p>
          Playing in the north? See the{" "}
          <Link to="/club/la-moraleja" className={guideLink}>Club de Pádel La Moraleja page</Link>.
        </p>
      </GuideSection>

      <GuideSection title="Ways to play">
        <p>
          <strong className="font-semibold text-[var(--ink)]">Open games.</strong> Hosted by players, with free
          places anyone in the area can take. Each community also has one all-levels open game every day.
        </p>
        <p>
          <strong className="font-semibold text-[var(--ink)]">Pozos & Americanas.</strong> Social events where
          you rotate courts and meet many players in one evening. Organisers announce them and you sign up in
          the app.
        </p>
        <p>
          <strong className="font-semibold text-[var(--ink)]">Lessons.</strong> Local coaches publish open times
          for private or small group lessons.
        </p>
        <p>
          You can see today's games on the{" "}
          <Link to="/play/madrid" className={guideLink}>open games in Madrid</Link> page.
        </p>
      </GuideSection>

      <GuideSection title="Common questions">
        <GuideQuestions items={QUESTIONS} />
      </GuideSection>

      <GuideSection title="Read next">
        <p>
          <Link to="/padel-apps-madrid" className={guideLink}>Social padel apps in Madrid</Link>, and what each
          one is for. Or read <Link to="/about" className={guideLink}>what PadelSetMatch is</Link> and how it
          differs from Playtomic.
        </p>
      </GuideSection>
    </GuideShell>
  );
}
