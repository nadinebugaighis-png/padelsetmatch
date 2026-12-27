import { createFileRoute, Link } from "@tanstack/react-router";
import { GuideShell, GuideSection, GuideRows, guideLink } from "@/components/GuideShell";

const TITLE = "About PadelSetMatch · Your local padel community";
const DESC = "Meet padel players in your neighborhood and clubs. Find games, coaches and Pozos & Americanas. Started in La Moraleja, Madrid. Free to use today.";
const URL = "https://padelsetmatch.com/about";

const FEATURES = [
  {
    "term": "Your community",
    "text": "Meet players in the neighborhoods and clubs where you play."
  },
  {
    "term": "Your game",
    "text": "Find a game or say when you’re free. See players’ level and playing style before you arrange a match."
  },
  {
    "term": "Club life",
    "text": "Discover Pozos & Americanas, league announcements and local coaches with lesson times."
  },
  {
    "term": "Free today",
    "text": "Available on iPhone, Android and the web, in English, Spanish and French. Court fees, lessons and paid events are separate."
  }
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
    <GuideShell eyebrow="About" title="PadelSetMatch" accent="Your local padel community" lead="A personal padel community around your neighborhood and the clubs where you play. Find people you enjoy playing with, not just people at your level.">
      <GuideSection title="In your community">
        <GuideRows rows={FEATURES} />
      </GuideSection>
      <GuideSection title="Close to home">
        <p>Started in La Moraleja, Madrid, with communities in London, Miami, Marbella and Dubai. Join several communities or start one where you play.</p>
        <p><Link to="/club/la-moraleja" className={guideLink}>Padel in La Moraleja</Link></p>
        <p>PadelSetMatch brings the players together. Court reservations happen through links to clubs, WhatsApp or Playtomic. It is independent and not affiliated with Playtomic.</p>
        <p><Link to="/support" className={guideLink}>Help and club enquiries</Link></p>
      </GuideSection>
    </GuideShell>
  );
}
