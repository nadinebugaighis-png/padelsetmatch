import { createFileRoute, Link } from "@tanstack/react-router";
import { GuideShell, GuideSection, GuideRows, GuideQuestions, guideLink } from "@/components/GuideShell";

const TITLE = "About PadelSetMatch · The social padel app for your area";
const DESC =
  "PadelSetMatch is a free app for finding padel players and games in your own area. Started in Madrid, with communities in London, Miami, Marbella and Dubai. Here is what it does and how it differs from Playtomic.";
const URL = "https://padelsetmatch.com/about";

const FACTS = [
  { term: "What it is", text: "A free social padel app. Players see who plays in their own area, join open games, and meet the people they will share a court with." },
  { term: "Who it is for", text: "Adult padel players of every level, from first lessons to competition, who want regular games close to home, and players who are new to a city or visiting." },
  { term: "Where", text: "Communities in Madrid (La Moraleja, and Salamanca & Chamberí), London (Chelsea & Battersea), Miami (Coconut Grove & Brickell), Marbella and Dubai. Players anywhere else can start a community for their own city or neighbourhood." },
  { term: "Price", text: "Free to download and free to use. The app does not sell court time or take payments." },
  { term: "Available on", text: "iPhone (App Store), Android (Google Play) and the web at padelsetmatch.com." },
  { term: "Languages", text: "English, Spanish and French." },
  { term: "Made by", text: "Moorish Arches S.L., Madrid, Spain." },
];

const FEATURES = [
  { term: "Players near you", text: "A directory of players in your community with their level, the side they play and when they are free." },
  { term: "Open games", text: "Any player can host a game and anyone in the area can take a free place. Every community also gets one all-levels open game each day." },
  { term: "Levels", text: "Each player chooses their own level on the familiar 0 to 7 scale. Nothing is calculated from results and there are no ranking tiers." },
  { term: "Pozos & Americanas", text: "Organisers announce social events, players sign up in the app and share a group chat." },
  { term: "Coaches", text: "Coaches publish open times for private or small group lessons and players request them." },
  { term: "Courts", text: "For known clubs the app links straight to the club's own booking page, Playtomic listing or WhatsApp." },
];

const VERSUS = [
  { term: "Playtomic", text: "A court booking service. You choose a club and a time, pay for the court, and can join open matches at that club." },
  { term: "PadelSetMatch", text: "A community of players. You start with the people in your area, agree a game, and then book the court wherever suits the four of you." },
  { term: "Together", text: "Many players use both. A host can paste a Playtomic match link into PadelSetMatch so friends see it and join on Playtomic. PadelSetMatch is independent and not affiliated with Playtomic." },
];

const QUESTIONS = [
  { q: "Is PadelSetMatch free?", a: "Yes. Downloading it, creating a profile, joining games and messaging players are all free." },
  { q: "Do I need to belong to a club?", a: "No. You join the community for the area where you live or play, not a club. Games happen at public clubs, community courts and private courts." },
  { q: "Can I book and pay for a court in the app?", a: "No. PadelSetMatch helps you find the players. To book, it sends you to the club's own page, to Playtomic, or to the club's WhatsApp." },
  { q: "How are levels decided?", a: "Players set their own level number between 0 and 7, using the same wording most Spanish clubs already use. You can change it whenever your game changes." },
  { q: "My city is not listed. Can I still use it?", a: "Yes. Choose Other when you sign up, add your city, and you become the first member of that community. Others who join from the same place will find you there." },
];

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [
      { rel: "canonical", href: URL },
      { rel: "alternate", hrefLang: "en", href: URL },
      { rel: "alternate", hrefLang: "es-ES", href: "https://padelsetmatch.com/sobre-padelsetmatch" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "MobileApplication",
          name: "PadelSetMatch",
          url: "https://padelsetmatch.com",
          description:
            "Free social padel app for finding players and open games in your own area. Communities in Madrid, London, Miami, Marbella and Dubai.",
          applicationCategory: "SportsApplication",
          operatingSystem: "iOS, Android",
          inLanguage: ["en", "es", "fr"],
          offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
          downloadUrl: "https://padelsetmatch.com/download",
          installUrl: [
            "https://apps.apple.com/app/padel-set-match/id6798219696",
            "https://play.google.com/store/apps/details?id=com.moorisharches.padelsetmatch",
          ],
          publisher: { "@type": "Organization", name: "Moorish Arches S.L.", address: { "@type": "PostalAddress", addressLocality: "Madrid", addressCountry: "ES" } },
        }),
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <GuideShell
      eyebrow="About"
      title="PadelSetMatch"
      accent="The social padel app for your area"
      lead="PadelSetMatch is a free app that helps padel players find people to play with close to home. It began in La Moraleja, Madrid, and now has communities in Madrid, London, Miami, Marbella and Dubai."
    >
      <GuideSection title="In short">
        <GuideRows rows={FACTS} />
      </GuideSection>

      <GuideSection title="What you can do">
        <GuideRows rows={FEATURES} />
        <p>
          A step by step tour is on the{" "}
          <Link to="/how-it-works" className={guideLink}>How it works</Link> page.
        </p>
      </GuideSection>

      <GuideSection title="How it differs from Playtomic">
        <p>
          The two do different jobs. Playtomic answers "where and when can I book a court?". PadelSetMatch answers
          "who can I play with around here?".
        </p>
        <GuideRows rows={VERSUS} />
        <p>
          More on this in our short guide to{" "}
          <Link to="/padel-apps-madrid" className={guideLink}>social padel apps in Madrid</Link>.
        </p>
      </GuideSection>

      <GuideSection title="Common questions">
        <GuideQuestions items={QUESTIONS} />
      </GuideSection>

      <GuideSection title="Contact">
        <p>
          Questions, press or club enquiries: visit the{" "}
          <Link to="/support" className={guideLink}>support page</Link>. Looking for a game in Madrid? Start with{" "}
          <Link to="/find-padel-partners-madrid" className={guideLink}>finding padel players in Madrid</Link>.
        </p>
      </GuideSection>
    </GuideShell>
  );
}
