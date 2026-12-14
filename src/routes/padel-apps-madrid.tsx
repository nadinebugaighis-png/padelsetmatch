import { createFileRoute, Link } from "@tanstack/react-router";
import { GuideShell, GuideSection, GuideRows, GuideQuestions, guideLink } from "@/components/GuideShell";

const TITLE = "Best social padel apps in Madrid: what each one is for | PadelSetMatch";
const DESC =
  "A short, honest guide to the apps Madrid padel players use to find games: Playtomic, WhatsApp groups and PadelSetMatch. What each does well and how they work together.";
const URL = "https://padelsetmatch.com/padel-apps-madrid";

const OPTIONS = [
  { term: "Playtomic", text: "The app most Madrid clubs use for court bookings. Best when you already know the club and the hour: you book and pay for the court there, and can join open matches at that club." },
  { term: "WhatsApp groups", text: "How most regular groups in Madrid organise themselves. They work very well once you are inside one. For a newcomer the difficulty is being added, and games get lost in a busy chat." },
  { term: "PadelSetMatch", text: "A community app built around your own area. You see the players who live or play near you with their level, join open games, and sign up for Pozos & Americanas. It is free and does not take payments." },
];

const CHOOSE = [
  { term: "You need a court", text: "Go to the club's booking page or Playtomic." },
  { term: "You need players", text: "Use PadelSetMatch to see who plays your level in your area, or join the daily open game." },
  { term: "You have both", text: "Keep your WhatsApp group. Nothing replaces four friends who already play together." },
  { term: "You are new in town", text: "Start with an all-levels open game or a Pozo. You meet many players in one session." },
];

const QUESTIONS = [
  { q: "Is PadelSetMatch a replacement for Playtomic?", a: "No. It does a different job. PadelSetMatch is for finding the people, and for known clubs it links you out to book the court. A host can also paste a Playtomic match link so friends see it and join on Playtomic." },
  { q: "Which app is best for meeting new players in Madrid?", a: "It depends on what you are missing. If you have a club but no regular group, an app organised by neighbourhood, such as PadelSetMatch, is the more direct way to meet players near you." },
  { q: "Are the levels the same across apps?", a: "PadelSetMatch uses the 0 to 7 scale and the wording players in Spain already know. In PadelSetMatch the number is chosen by each player and is never calculated from results." },
  { q: "Who wrote this guide?", a: "The PadelSetMatch team, so read it with that in mind. PadelSetMatch is independent and is not affiliated with Playtomic or WhatsApp." },
];

export const Route = createFileRoute("/padel-apps-madrid")({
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
      { rel: "alternate", hrefLang: "es-ES", href: "https://padelsetmatch.com/apps-padel-madrid" },
    ],
  }),
  component: PadelAppsMadridPage,
});

function PadelAppsMadridPage() {
  return (
    <GuideShell
      eyebrow="Madrid guide"
      title="The best social padel apps in Madrid"
      accent="What each one is for"
      lead="Madrid players usually rely on more than one tool: one to book the court and another to find the people. This short guide explains what each does well, so you can choose by what you are missing."
    >
      <GuideSection title="The three ways Madrid organises a game">
        <GuideRows rows={OPTIONS} />
      </GuideSection>

      <GuideSection title="Which to use, and when">
        <GuideRows rows={CHOOSE} />
      </GuideSection>

      <GuideSection title="Where PadelSetMatch fits">
        <p>
          PadelSetMatch is organised by community rather than by club. In Madrid that means La Moraleja, and
          Salamanca & Chamberí, with players free to start a community for any other area. Inside your community
          you see the players, the open games, the social events and the coaches of that area only.
        </p>
        <p>
          Read the full description on the <Link to="/about" className={guideLink}>About page</Link>, or go
          straight to <Link to="/find-padel-partners-madrid" className={guideLink}>finding padel players in Madrid</Link>.
        </p>
      </GuideSection>

      <GuideSection title="Common questions">
        <GuideQuestions items={QUESTIONS} />
      </GuideSection>
    </GuideShell>
  );
}
