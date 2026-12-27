import { createFileRoute } from "@tanstack/react-router";
import { GuideShell, GuideSection, GuideRows } from "@/components/GuideShell";

const TITLE = "Free padel courts near you · PadelSetMatch";
const DESC = "Find games marked Free court on PadelSetMatch. Meet local players with court access and confirm entry conditions with the host.";
const URL = "https://padelsetmatch.com/free-padel-courts";
const ROWS = [
  {
    "term": "Find a game",
    "text": "Join your local community and look for a Free court game. A private court is not automatically free."
  },
  {
    "term": "Confirm access",
    "text": "Ask the host about guest access and any conditions before travelling. The tag is supplied by the host, not a guarantee from PadelSetMatch."
  },
  {
    "term": "Other courts",
    "text": "Check your council or club directly for prices and availability. Discounted court time is not the same as free court time."
  }
];

export const Route = createFileRoute("/free-padel-courts")({
  head: () => ({
    meta: [{ title: TITLE }, { name: "description", content: DESC }, { property: "og:title", content: TITLE }, { property: "og:description", content: DESC }, { property: "og:type", content: "article" }, { property: "og:url", content: URL }, { name: "twitter:card", content: "summary" }],
    links: [{ rel: "canonical", href: URL }, { rel: "alternate", hrefLang: "en", href: URL }, { rel: "alternate", hrefLang: "es", href: "https://padelsetmatch.com/pistas-de-padel-gratis" }],
  }),
  component: FreeCourtsPage,
});

function FreeCourtsPage() {
  return (
    <GuideShell  eyebrow="Guide" title="Free padel courts" accent="Near you" lead="Some players have access to residential or private courts and need people to play with. On PadelSetMatch, look for games the host has marked “Free court”.">
      <GuideSection title="Before you play"><GuideRows rows={ROWS} /></GuideSection>
    </GuideShell>
  );
}
