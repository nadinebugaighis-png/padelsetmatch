# Routes

- Conversation grids use zero-minimum columns and shrinkable cards with wrapping previews, so long links or player names cannot push delete controls off phone screens.

- Members-list suspension controls pass the signup user ID to the existing admin action, which resolves the profile ID after checking the admin role; report controls keep using profile IDs so neither path confuses identity with player ownership.

- Show other players' saved photos through photoSrc() (src/lib/photo-src.ts) at the smallest fitting width, never the raw photo_url; some originals are 15 MB+ and load slowly. Own-photo and admin moderation views may stay raw.
- /api/public/photo keeps each resized size in the private photo-thumbs bucket (keys from src/lib/photo-thumbs.ts, owner folder first) and requires the signed-in viewer's weekly pass (photo-pass.server.ts, set in /app beforeLoad) and runs the eligibility and block check on every request before returning it; photo cleanup and account deletion must remove those copies too. Resizing large originals on every visit took 1-2 s per photo.
- Play feed cards show each player's level number under their name (playerLevel/levelRating from level-label.ts, so the chosen number or a legacy band span), because players want to judge the game before opening or joining it.
- Public guide pages (/about, /find-padel-partners-madrid, /padel-apps-madrid and their Spanish twins /sobre-padelsetmatch, /buscar-jugadores-padel-madrid, /apps-padel-madrid) share GuideShell and state only facts the app really offers; when communities, price, stores or languages change, update them together with public/llms.txt so search and AI answers stay accurate.

- Keep /how-it-works as a permanent redirect to /about; public navigation links directly to the English or Spanish About page, so old bookmarks work without advertising retired content.
- Withdraw photo access before cleanup and delete replaced/removed owned objects; the resize endpoint serves only the exact photo URL saved on a current eligible profile, never withdrawn ones, and streams the resized bytes under its own stable URL with a private device cache, because per-request signed redirects made every visit re-download every photo.
- /app beforeLoad awaits only the saved session; the photo pass and the first screen's data (profile plus Home list for members, place list for new players, keyed exactly as the screens key them) start there un-awaited, because awaiting them stacked several round trips before members saw anything.
