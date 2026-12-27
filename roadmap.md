# Concise public website, December 2026
- [x] Consolidate five overlapping guides into English/Spanish About with permanent redirects; keep public guest games working.
- [x] Shorten About and both free-court guides, replace La Moraleja sample content with factual community copy and simplify navigation/search listings.
- [x] Shorten and translate Terms and Privacy without removing essential disclosures.
- [x] Five redirect tests pass; nine-page sitemap, public content, EN/ES/FR legal pages, navigation and guest games verified at 320, 420 and 1280px with no overflow or browser errors. Latest build checks pass; physical devices and legal review remain outside this check.

# Legal pages, December 2026
- [x] Update Terms for coaching, booking links, leagues, notifications and account deletion, with a fixed date.
- [x] Update Privacy translations for community content, league contacts, push, storage, analytics and app diagnostics.
- [x] Build checks pass. Public Terms, Privacy in English/Spanish, external policy link and deletion navigation checked at 320, 420 and 1280px with no overflow or browser errors. Legal review remains the owner’s responsibility.

# iPhone sign-in and notifications

## Refined Home & Pozos draft
- [x] Keep community heading and compact white league shortcut; add two Home quick actions and conditional upcoming matches.
- [x] Group bell and settings in the header, retaining languages and local sign-out.
- [x] Keep league announcement, inline voting and upcoming pozos in vertical order.
- [x] 482 tests pass using a temporary test-only configuration without the app compiler; 48 focused tests also pass with the default configuration. Signed-in 420px checks cover EN/ES settings, sign-out, bell, quick links, filters, upcoming-match links, empty heading suppression, voting/reload and league detail return with no console/page errors. Physical phones remain untested; only draft example data used.

## Home LCP (21 December 2026)
- [x] Measure real-visitor p75 by page; home LCP is 4.53 seconds with 93 readings, while interaction and layout stability are healthy.
- [x] Paint the anonymous heading, brand and first-visit notice in the initial HTML without changing saved-account redirects or consent behavior; reduce the wordmark from 177 KB to 58 KB.
- [x] Verify no-JavaScript first paint, normal sign-up controls, acknowledged-notice suppression and a saved-account redirect on phone-sized screens. Local largest paint measured 108ms first visit and 220ms returning; ten entry tests pass and browser consoles are clean. Real-visitor improvement requires publication and new visits.

## Optional logos for new communities
- [x] Add an optional, permission-aware logo picker to both add-place forms, one per entered place in Edit profile.
- [x] Show uploaded artwork in the directory and Home heading through private signed-in access, preserving official artwork and deleting owned files with the account.
- [x] Thirty-five focused tests pass. A real phone-sized upload appeared in both views, contrast was rechecked, and the disposable profile, registration and image file were confirmed removed.

## Simple community choices and official Madrid logos
- [x] Let new players choose several clubs, universities or neighbourhoods before continuing.
- [x] Show the supplied El Estudiante, Club de Tenis La Moraleja and IE University logos inside Madrid; remove the duplicate club card.
- [x] Simplify profile place editing and show up to three chosen communities on the profile.
- [x] Thirty-nine focused tests pass; directory, multi-choice editor, removable tags, custom-place route and saved profile checked at phone size without changing real profiles. A fresh account's final Continue navigation remains unverified because the existing-account redirect could not be isolated.

## Seen marks and calmer community feed (15 December 2026)
- [x] Seen ticks and a quiet "Seen" line in private conversations and match chats.
- [x] Remove the line under Like/Comment and the line beside comments; soften the line between posts.
- [x] Five rule tests pass; real conversations show one tick for sent, two for seen and the Seen line; a match chat shows times and ticks and records the read; feed checked at phone size. The names line in a match chat awaits other players opening it.

## Community feed upgrade
- [x] Add optional private photo uploads and persistent one-tap post likes.
- [x] Keep the refined text-first feed, comments and moderation.
- [x] 22 focused tests passed. Signed-in browser checks verified photo posting, persistent likes/unlikes, comments, photo removal/re-attachment, deletion and 393px layout. Temporary posts, likes and photos removed; physical iPhone remains untested.

## Retire How it works
- [x] Replace the old page with a permanent About redirect and update English/Spanish navigation and search listings.
- [x] Verified the 301 redirect, signup About navigation, English/Spanish public pages, phone layout and removal from sitemap and AI page listings.

## Conversation list right-edge cropping
- [x] Reproduce cards extending beyond a 393px phone screen and constrain grid columns, cards and long previews without changing chat actions.
- [x] Browser checks at 320, 393, 420 and 1280px confirm every card and delete button stays within the screen, with no page errors. Physical iPhone remains untested.

## Message links and bubble width
- [x] Render safe web links in player, match, pozo and availability chats, keeping link taps separate from message menus.
- [x] Five link regression tests pass; Saira's real message opens its unchanged destination on desktop click and phone tap without opening Copy/Edit, and the full link wraps inside its bubble. External navigation intercepted, no group joined. Physical iPhone handoff remains unverified.

## Community comment identity
- [x] Resolve post and comment authors together under existing player privacy rules.
- [x] Show saved commenter name, photo and city in feed previews and the full list.
- [x] Five regression tests pass; Max’s real name, Berlin and loaded photo verified on desktop and phone-sized community feed. Full-list data covered by tests.

## Suspended member reinstatement QA
- [x] Confirm current profile policies hide suspended players from the member-action lookup.
- [x] Use a verified-admin-only lookup without broadening player access; cover suspended-profile regression and denied callers.
- [x] Temporary suspended player reinstated in Admin Members, persisted after reload and checked at phone size; focused regression tests pass. Temporary test profile removed.

## Member reinstatement (10 December 2026)
- [x] Restore Cristina's existing profile without changing other players.
- [x] Add direct Reinstate/Suspend controls in Members, retaining protected admin actions and confirmation for suspension.
- [x] Five focused tests pass for profile-ID resolution, both suspension states and administrator-only access; signed-in desktop/phone checks confirm Cristina active, cancelled suspension and a suspended member's Reinstate button. No other real member status changed during checks.

## Calm signup (8 December 2026)
- [x] Simplify signup and sign-in controls, preserving existing account and redirect flows.
- [x] Desktop and phone checks pass: mode switching, password visibility, one-password submission (mocked, no real account created) and Spanish labels. Apple/Google completion and physical iPhone remain untested.

## On-demand compatibility reads (6 December 2026)
- [x] Remove Discover pre-generation and answer-driven read refreshes; preserve reads requested when opening a player.
- [x] Ten focused checks pass; signed-in Discover requests zero reads on load and one after tapping Nela, whose saved read displays with no page errors. Preview build passes.

## Close pozo sign-ups (1 December 2026)
- [x] Let the organiser or an admin close and reopen sign-ups in one tap.
- [x] Block new sign-ups and invitations in the database while preserving existing players, details and chat.
- [x] Show closed status on event cards and verify the signed-in organiser and player flows; direct database denial, reload persistence and cleanup confirmed, with all 370 tests passing.

## Pozo organiser and group chat (1 December 2026)
- [x] Move the 15 December GöPlayExperiences pozo to Mido; the saved organiser now reads back as Mido.
- [x] Add a private group chat for the organiser and signed-up players, with editing, deletion and message alerts.
- [x] Four chat-access checks and all 366 app tests pass; signed-in phone checks confirm Mido, joined-player access, send/edit/delete read-back and no page errors. Disposable events and messages were removed.

## Photo speed (1 December 2026)
- [x] Compress signup photos before uploading; real browser conversion verified.
- [x] Index saved photo addresses; index confirmed in the database.
- [x] Prepare all three thumbnails after photo saves without delaying the response; temporary player's current sizes confirmed in storage.
- [x] Implement internal edge byte caching behind a fresh eligibility check, with private browser responses and retry bypass.
- [x] Upgrade to Mini; database healthy after the restart, memory at 46% and connections low.
- [x] Verify profile and onboarding uploads, visible photo read-back, real grid thumbnails, and withdrawn-photo denial; remove temporary player and files.
- [ ] Verify edge-cache hits on the published app (requires publication; local preview has no Cloudflare edge cache).

## Pozo editing (1 December 2026)
- [x] Add organiser editing with saved event values; retain poster, sign-ups and invitations.
- [x] Eleven focused checks pass; signed-in edit/save/reload verified on a disposable pozo, including name, club, capacity, details and unchanged local start time. Phone and tablet screens checked with no page errors.

## Washington DC and Northern Virginia court booking (30 November 2026)
- [x] Verify active venues and official booking links; exclude announced venues that are not open yet.
- [x] Add a DC area tab with five clubs and open it automatically for Washington DC and Northern Virginia players.
- [x] Run focused tests and verify the tab, club search and outgoing booking links on a signed-in phone-sized screen.

## Player-card cleanup and full app scan (29 November 2026)
- [x] Remove the top-right add control from player cards while keeping the play-request shortcut and profile messaging intact.
- [x] Run quick security checks and all 341 automated checks; verify signed-in phone/desktop pages, club games, invitations, sharing, reload sign-in and exact community scroll restoration. Fix the missing club schedule and realistic iPhone session checks.
- [ ] Review the deep security scan result when it finishes; the scan is running asynchronously.
- [x] Record remaining physical-device and external-service checks for after publication; dependency audit also reports upstream advisories in platform/framework packages, so no risky framework upgrade is bundled into this fix.

## Match invitations and sharing (29 November 2026)
- [x] Replace the empty friend-only invite list with community players, recent teammates and name search; let hosts and joined players invite.
- [x] Use the phone share sheet and direct WhatsApp sharing with a copy-link fallback; correct invite links to the live site.
- [x] Eleven focused checks pass; signed-in host search/share and disposable joined-player invitation send verified with no page errors. Physical-phone WhatsApp opening remains a post-publish device check.

## One-time notification prompt (29 November 2026)
- [x] Show today's signed-in players one notification opt-in prompt only, reusing native and browser registration and preventing a second after-match prompt; nine focused checks pass and signed-in dismissal, activation, cleanup and reload behavior verified. Real device push delivery still requires a physical device.

## La Moraleja club preview page
- [x] Build the private club page (navy/lime branding, club news, open games, competitions, QR, WhatsApp booking); kept hidden with no in-app link, reachable only by its address.
- [ ] Publish the site so the page appears at padelsetmatch.com/club/la-moraleja (requires Nadine's publish).
- [ ] Replace the redrawn logo with their official logo file and the sample news, games and competitions with real club content (requires the club's files and decisions).

## Shared matches open in the installed app
- [x] Prepare iOS Universal Links, Android App Links, safe cold/warm link handling and new release versions; 15 focused checks, typecheck and preview build pass.
- [ ] Add the Google Play app-signing SHA-256 fingerprint (requires Nadine's Play Console certificate details).
- [ ] Publish website association files, upload both signed builds and verify WhatsApp links on physical iPhone/Android devices (requires Nadine's Mac and store access).

## Thorough app QA
- [x] Investigate installed-iPhone blank opening; bound session/navigation waits, add a visible retry screen without clearing saved login. Ten checks pass; simulated iPhone delayed verification shows retry, normal saved-session opening reaches /app/grid; build OK. Exact screenshot failure and physical iPhone confirmation remain unverified until Nadine checks after publication.
- [x] Review signup, profiles, player grid, compatibility, matches, notifications, privacy and unused controls; 30 tests pass, signed-in phone/desktop browsing and 40 images checked; findings and unverified flows recorded in the QA report dated 1 November 2026. Audit only; no app/data fixes performed.
- [x] Review the completed deep security scan: guest removal, withdrawn photos and unsafe short links need fixes; the shared club directory remains intentionally visible.
- [x] Fix raw-answer privacy, host-only guest cancellation, unsafe sharing, withdrawn-photo signing/storage access, truthful deletion and retry, adult age/range validation, form limits, chat draft retention/update refresh, nonblocking notification taps, Google failure handling, invite redirect preservation, account-wide daily answers, translations and missing page metadata. 35 automated checks passed; disposable players verified daily-save/read-back/cross-device dismissal, private-answer denial, guest token join/room/leave, unsafe link rejection, withdrawn-photo denial and permanent profile/identity deletion.
- [ ] Verify native cold launch, push delivery, hosted Google/Apple sign-in and live club suggestions after publication (requires Nadine's physical devices and hosted external services).
- [ ] Verify two-person chat edits/deletes and unread-notification failure navigation after publication (requires live realtime delivery and notification states; code and focused checks pass, not a full device end-to-end claim).

## Match date and time clarity
- [x] Replace the combined date/time field with a light calendar and readable hour/minute choices; signed-in phone/desktop checks selected 31 October at 18:30 with no overflow or page errors, and build passes. Publication and real-device check remain with Nadine.

## Club search clarity and speed
- [x] Lighten location choices and suggestion list; reuse matching fetched clubs immediately, cache repeat searches and use an 80ms typing delay. Seven tests and app checks pass; signed-in phone/desktop checks confirm the form and manual-location path, with no overflow or page errors. No match rules or store uploads changed.
- [ ] Verify live Google club results and selection on the published website (Maps-dependent checks are unavailable in the sandbox; requires publication and Nadine's check).

## Matches page clarity
- [x] Simplify the header, move Start a match into it, calm date selection and tuck level/time choices behind Filters; three date tests pass and signed-in phone/desktop checks verify search, dates, filters, My matches and new-match navigation with no page errors. Live rollout requires website publication.

## Match card colours
- [x] Alternate the demo's lavender, green and amber date blocks by calendar day; date filters unchanged. Signed-in mobile/desktop checks show November 3 lavender and November 11 gold, no page errors, and build OK.

## Notification response delay
- [x] Remove notification delivery from the response-critical path using Worker waitUntil and request deduplication; 16 tests pass, signed-in grid requests return successfully, and preview build passes. Published/iPhone delivery check still requires publication and a device.

## Viewed notifications
- [x] Automatically acknowledge visible alerts and remove the manual button; keep links usable while open and invitations until answered. Seven focused tests and preview build pass; signed-in empty-list check passes.
- [ ] Verify automatic clearing with a real unread notification after publication (Nadine's tested inbox had no unread alerts).

## iPhone force-close reopening
- [x] Hide welcome and sign-in while native restoration resolves; eight tests pass and signed-in browser checks reach grid with zero visible welcome/login frames. Signed-out form remains available.
- [ ] Publish the flash-prevention change and verify a cold launch on Nadine's iPhone (requires publication and device check).
- [x] Route saved-in native app launches from the welcome page to the player grid; seven tests and authenticated browser reopening checks pass.
- [ ] Confirm reopening on Nadine's iPhone after the website correction is published (requires device check).

## Google Play deletion page
- [x] Add public account and individual-data deletion instructions with links to existing controls.
- [x] Verify the public page and profile sign-in link; preview build passes.
- [ ] Publish the deletion page (requires Nadine to publish the website).

- [x] Finish saved sign-in protection; browser reopen/connection checks and native script tests pass (real iPhone check pending).
- [x] Complete native push callbacks, tap handling, registration retries and leased background delivery.
- [x] Prepare version 1.0.2 / build 18 and release instructions.
- [ ] Configure Apple push credentials (waiting for Nadine's Apple key).
- [ ] Verify delivery and reopening on a real iPhone (requires new Apple build and credentials).
## Grid questions replace the personality page
- [x] Expand grid question bank to 35 (pádel 15, personality 11, lifestyle 9) and remove the signup Personality page; 8 question checks pass.

## Neighbour areas
- [x] Add La Moraleja to the 16 neighbours Nadine listed (Madrid-only or empty locations).

## No-photo card artwork
- [ ] Show Nadine court-view line-art mockup for empty player cards; build chosen design as inline SVG variants behind the initial in PlayerPhoto fallback (awaiting her pick).

## Deep scan fixes and profile drawer polish (15 Nov)
- [x] Fix 4 deep-scan findings: no-show reports, player-written scores, blocked-player photo links, sign-up redirect.
- [x] Remove fine lines in the "You two" section; show the star note only after tapping the star.
- [x] Speed up compatibility reads (lighter AI thinking, warm more players).

## Second nationality (15 Nov)
- [x] Optional second nationality on the profile form; cards show both with a plain space (e.g. "Libyan British"); matching checks both.

## Floating bar, + menu, coaches and competitions
- [x] Floating see-through green bar; + menu with Book a court, Create a match, Book a coach, Share the app.
- [x] "Where are you playing?" step before the match form.
- [x] Book a coach: coaches share times, players request, coach accepts/declines; checked end to end with two test players.
- [x] Competitions: announcements by default, in-app sign-up only when hosted by PadelSetMatch.
- [ ] Publish the website so players see it (requires Nadine to publish).

## Play page filters and area feed
- [x] Remove the second bell (match alerts now open from Filters), add Filters (level, time, places left) and area chips for players with two or more areas; the feed shows only games in each player's own areas. 11 focused tests pass; signed-in phone check verified chips and filters.
- [ ] Bring in open matches from nearby clubs' Playtomic (needs each club's Playtomic API key or Playtomic Connect approval).

## Connect: Who can play?
- [x] Turn Connect into "Who can play?": pick day + morning/afternoon/evening, one-tap "Me too", local to the player's areas, alerts to others in the same slot; community board kept below.
- [ ] Connect cards: no Chat button (chat opens by itself), quiet Leave link kept, tap own name also leaves after confirmation

## Communities directory
- [x] Communities page (yours + all by country/city with member counts), start/join/leave, visit another community on Home and Play, signup picks from the live list, contact Nadine by WhatsApp/email. Tests and signed-in phone checks pass.
- [x] Organiser emails now go to Nadine@padelsetmatch.com; the mistaken "La Moraleja" city entry was moved to Madrid · La Moraleja, so the list shows only real cities.
- [x] Confirm the organiser contact email.
- [x] Padelodontics (dentists) under London with its gold seal; Tarik in it, keeping Chelsea & Battersea.
- [x] Press and hold a community to share it; the shared link shows that community first with Join.

## Same experience in every community
- [x] Extend daily open-game boxes to every community, including Padelodontics; 44 active schedules, 35 checks pass, signed-in phone Play card and match details verified without overflow or page errors.
- [x] Dubai/Marbella neighbourhoods count as the whole city on Play and Connect.
- [x] Coaches and classes shown only from the player's own city.
- [x] App invite names the sharer's own community.
- [x] Daily open game for Salamanca & Chamberí, Miami and Marbella.
- [x] Book a court: real clubs and tabs for Marbella, Dubai and Miami; open on the player's own city.

## Home grid density on phones
- [x] Home player grid now 3 across on phones (4 on tablets, 5 on large screens) with square photos, one name line plus one place-and-level line, world toggle moved onto the title row: three full rows fit on the new iPhone. 302 tests pass, build OK, checked at 360/393/402 and 1280 wide.

## Pozos and Americanas naming (1 December 2026)
- [x] Rename the event tabs, creation action, headings and club section; preserve sign-ups, invitations and existing links.
- [x] Eight event tests pass; signed-in navigation and creation form checked at phone widths down to 320px, plus 751px and desktop. No horizontal overflow or page errors; preview build passes.

## Search visibility and AI search (14 December 2026)
- [x] English pages: /about, /find-padel-partners-madrid, /padel-apps-madrid, linked from How it works, listed in the sitemap and llms.txt; app description added for search engines.
- [x] Spanish versions: /sobre-padelsetmatch, /buscar-jugadores-padel-madrid, /apps-padel-madrid, paired with the English pages.
- [ ] Off-site mentions (reviews, Reddit replies, club and directory listings): waits on Nadine, cannot be done from the app.
- [ ] Link Google Search Console so search results can be tracked: waits on Nadine.

## Notices, upcoming games and pozo structure (15 December 2026)
- [x] Notices: solid deep-green cards, calm wording for technical failures, styled confirmation window replacing every system pop-up.
- [x] Play page: "Coming up" lists games already made for later days under Today and Tomorrow.
- [x] Pozos and americanas: organiser picks courts and length; the app shows players, rounds, round times and courts filling four by four.
- [ ] Pozo on the day (draw, scores, automatic court moves): not built; only as a complete feature if Nadine asks.

## Club members into their new communities
- [x] With Nadine’s approval, add Toño, Sofie, Vero and David Jadot to Club El Estudiante, and Antonela Tuca to Club de Tenis La Moraleja. Confirmed all five saved memberships, preserving existing communities and private club settings.

## Expanded editable presentations
- [x] Add ecosystem, academy partnerships, brand activations, circuit and pilot slides to both decks, separating proposals from existing features.
- [x] Add editable privacy-safe phone illustrations with sample names, posts and game details, and blurred illustrative photos.
- [x] Replace illustrations with Nadine’s actual player-grid and availability screenshots, crop out account controls, blur full photos, retain first names and omit the empty games page. Both new 11-slide v3 decks validated and visually reviewed.
- [x] Both 11-slide PowerPoints pass file validation, text and numbering checks, and visual review of all 22 slides. Corrected brand spelling after first review. New versions saved in Files; app code unchanged.

## Welcome kit suggestions and silver phones
- [x] Add sourced potential Spanish welcome-kit partners and the proposed first kit to both editable decks, without implying sponsor agreements.
- [x] Use silver iPhone Air style frames for the supplied blurred app screenshots, preserving their proportions and omitting the empty games page.
- [x] Validate both 13-slide v4 decks, review all slides, shorten overflowing kit copy and verify the corrected slides. Save new PowerPoints in Files; app unchanged.

## Global investor presentation and curated lifestyle
- [x] Apply the uploaded corrections, check source consistency and preserve the real blurred app screens in silver phone frames.
- [x] Add proposed curated membership, city hosts, premium partner standards and an ongoing weekly/monthly/annual rhythm.
- [x] Validate editable PowerPoint and PDF, review every slide and deliver new versions.

## Photos that sometimes don't appear (19 December 2026)
- [x] Photos refused for a missing viewing pass (seen live tonight) now wait for the pass and recover when the app returns or signal comes back; recovery checked in the preview, 9 photo tests pass. Real iPhone check after publishing.
- [x] Reopened the Meta ad account connection; Nadine declined. No connection or campaign created. Area and budget remain provisional until she resumes.

## Quick league interest poll
- [x] Save private votes from Home and the public share link.
- [x] Add one-tap voting, short bilingual wording and admin totals.
- [x] English/Spanish phone and desktop checks, anonymous and signed-in reload/change flows, and administrator source totals passed. Three rule tests pass; direct anonymous table access is denied and all four test votes were removed. Physical phone sharing remains untested.

## League question, one time only (20 December 2026)
- [x] Full-screen pop-up with the league as headline, one vote, X closes it for good, only a week after joining, app-only voting.
- [x] "Welcome, player" notice once per account.
- [x] Checked at phone size: a same-day player is not asked, an older player sees it, X closes it, a vote saves and it stays away after reload. Not exercised: the saved "closed" state after X, and a fresh signup's single welcome.

- [ ] First Instagram ad campaign (North Madrid downloads): EUR 5 a day, EUR 60 maximum, Instagram only; Meta account saved; images, copy and launch approvals still needed
- [x] Verify spending protection: existing EUR 40 account cap, EUR 0 spent, EUR 40 prepaid funds and no campaigns. Keep the stricter cap unchanged; EUR 60 remains the user maximum.

## League voting and discovery (21 December 2026)
- [x] Allow immediate voluntary voting inside Discover the league, including new players and players who dismissed the automatic question; retain one vote and the one-week automatic prompt.
- [x] Add a compact Home shortcut to Pozos & Americanas with the new league clearly named.
- [x] Nine rule tests pass; signed-in Home shortcut, league opening and return checked on phone and desktop. Simulated new-player voting, failed-save retry, percentage results and no second vote after reload pass. Real vote count remains six; no new live vote submitted. Physical phone remains untested.
