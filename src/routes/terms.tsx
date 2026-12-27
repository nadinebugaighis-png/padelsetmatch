import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Terms of Service · PadelSetMatch" },
      { name: "description", content: "Terms of Service for PadelSetMatch, the padel community app, matches, coaching and events." },
      { property: "og:title", content: "Terms of Service · PadelSetMatch" },
      { property: "og:description", content: "Terms of Service for PadelSetMatch, the padel community app, matches, coaching and events." },
      { property: "og:url", content: "https://padelsetmatch.com/terms" },
    ],
    links: [{ rel: "canonical", href: "https://padelsetmatch.com/terms" }],
  }),
  component: Terms,
});

function Terms() {
  return (
    <main className="bg-[var(--paper)] min-h-screen max-w-2xl mx-auto px-6 py-10 text-[var(--ink)]/90 space-y-4">
      <Link to="/" className="text-xs uppercase tracking-widest text-[var(--ink)]/82">← Home</Link>
      <h1 className="text-display text-4xl">Terms of Service</h1>
      <p className="text-sm text-[var(--ink)]/82">Last updated: 27 December 2026</p>

      <p>
        PadelSetMatch is a padel community and match-finding app operated by <b>Moorish Arches
        S.L.</b> (Madrid, Spain). By creating an account you agree to these terms.
      </p>

      <h2 className="text-display text-2xl mt-6">1. What PadelSetMatch is</h2>
      <p>
        PadelSetMatch helps players find suitable playing partners in their communities, organise
        matches, share community posts, request coaching lessons and discover classes, pozos,
        americanas and leagues. It is a padel community service, not a dating app. Court-booking
        links take you to Playtomic, WhatsApp or a club’s own service. A match listed here does not
        itself reserve a court: confirm the reservation, price and conditions with the venue.
      </p>

      <p>
        Coaches may publish their status, rates and available slots through the app’s coaching
        features. A lesson request is not confirmed until the coach accepts it. Coaches are
        responsible for accurate listings, any required qualifications and insurance, and agreeing
        payment and cancellation arrangements with the player. The app does not collect coaching
        payments or certify a coach’s qualifications.
      </p>
      <p>
        For leagues, classes and other events, check who the organiser is. PadelSetMatch-hosted
        events will be identified as such; other organisers are responsible for their own events.
        An announcement or interest vote is not a paid entry or guaranteed place. Before accepting
        a paid entry, the organiser must provide the price, inclusions, schedule and cancellation
        or refund terms. The app is currently free to use; any future paid membership will require
        separate pricing and terms before you subscribe.
      </p>

      <h2 className="text-display text-2xl mt-6">2. Who can use PadelSetMatch</h2>
      <p>
        You must be <b>18 or older</b>. One account per person. You must provide accurate information
        about yourself, including a real first name. If you upload a profile photo, use a recent
        photo of yourself (preferably playing padel). Impersonation, fake profiles and duplicate accounts are not allowed.
      </p>

      <h2 className="text-display text-2xl mt-6">3. How you behave on the app (zero tolerance)</h2>
      <p>
        <b>There is zero tolerance for objectionable content or abusive users.</b> By creating an
        account you agree to this End User Licence Agreement and accept that objectionable content
        and abusive behaviour are strictly prohibited.
      </p>
      <p>
        No harassment, hate speech, threats, doxxing, scams, spam, nudity or sexual content, content
        involving minors, violence, or impersonation. Coaching listings and event announcements are allowed through the app’s intended
        features. Unsolicited advertising, scams, unauthorised court rentals, prostitution or
        unrelated paid services are not allowed. Treat every
        player the way you'd want to be treated on a court.
      </p>
      <p>
        Use the available report controls for profiles, conversations, posts and comments, and
        block a player from their profile menu. Reported content is reviewed within 24 hours; content that
        breaches these rules is removed and the responsible account is suspended or permanently
        banned. Any paid event’s refund terms and mandatory consumer rights still apply.
      </p>


      <h2 className="text-display text-2xl mt-6">4. Meeting in person</h2>
      <p>
        Matches should be played at public padel clubs, ideally booked through Playtomic or another
        legitimate court-booking service so the meeting is at a supervised venue. For player-arranged matches and independent lessons,
        participants and providers are responsible for their arrangements. This does not remove
        any responsibility we have by law or for events we organise ourselves.
        Meet in public, tell a friend, and trust your instincts. If a match is at a private or
        residential court, hosts must flag it as "Private" so other players know before joining.
      </p>

      <h2 className="text-display text-2xl mt-6">5. Reports, suspensions and bans</h2>
      <p>
        We may restrict or suspend an account while investigating credible safety reports.
        Repeated no-shows, abusive conduct or confirmed bad-faith behaviour may result in
        suspension or a permanent ban. Contact us if you believe a moderation decision is wrong.
      </p>

      <h2 className="text-display text-2xl mt-6">6. Your content and privacy</h2>
      <p>
        You keep ownership of your photos, bio, posts, comments and messages. You grant Moorish Arches S.L. a limited,
        non-exclusive licence to display them inside the app for the sole purpose of running the
        service. Private messages are stored to run chat and may be reviewed for reported abuse or lawful
        requests. Playing style answers are processed to calculate game fit; selected facts and
        permitted shared answers can appear on player cards or in AI summaries. Community posts,
        comments and photos are visible to the audience of that feed. Optional notifications may
        show names, availability and message previews on your lock screen. See our{" "}
        <Link to="/privacy" className="underline">Privacy Policy</Link> for the full detail.
      </p>

      <h2 className="text-display text-2xl mt-6">7. Account deletion</h2>
      <p>
        You can delete your account from Me, Settings, then “Delete my account”, with confirmation.
        The public <Link to="/delete-account" className="underline">account deletion page</Link>
        explains the steps without requiring sign-in or an app download. Deletion is permanent and
        removes your profile, matches, messages and Playing style answers within 30 days. Safety records
        (reports against you) may be kept for up to 12 months to prevent immediate re-registration
        after a ban.
      </p>

      <h2 className="text-display text-2xl mt-6">8. No guarantees</h2>
      <p>
        We don't guarantee that you'll find matches, that other players will show up, or that anyone
        you meet is who they say they are. The service is provided "as is" without warranties, to the
        extent allowed by Spanish and EU consumer law.
      </p>

      <h2 className="text-display text-2xl mt-6">9. Liability</h2>
      <p>
        To the maximum extent permitted by law, Moorish Arches S.L. is not liable for indirect or
        consequential losses arising from your use of the app or from meetings arranged through it.
        Nothing in these terms excludes liability that cannot be excluded under Spanish law
        (including gross negligence and wilful misconduct).
      </p>

      <h2 className="text-display text-2xl mt-6">10. Changes</h2>
      <p>
        We may update these terms. If we make material changes we'll notify you inside the app before
        the changes take effect.
      </p>

      <h2 className="text-display text-2xl mt-6">11. Governing law</h2>
      <p>
        These terms are governed by the laws of <b>Spain</b>. Any dispute will be submitted to the
        competent courts of <b>Madrid</b>, without prejudice to any mandatory consumer-protection
        rights you have in your country of residence.
      </p>

      <h2 className="text-display text-2xl mt-6">12. Contact</h2>
      <p>
        Moorish Arches S.L., Madrid, Spain. For questions, moderation appeals or privacy requests,
        email <a href="mailto:Nadine@padelsetmatch.com" className="underline">Nadine@padelsetmatch.com</a>
        {" "}or use “Make this app better” on Me. Do not send your password. See our
        {" "}<Link to="/support" className="underline">Support &amp; safety page</Link>.
      </p>

      <div className="pt-6 text-sm">
        <Link to="/privacy" className="underline">Privacy Policy →</Link>
      </div>
    </main>
  );
}
