- Own chat messages and comments open Edit/Delete only through HoldMenu (press and hold; click on desktop), never inline icon buttons, so chats stay clean.
- HoldMenu menus also offer Copy (copyText prop) on every message and comment; admins get Delete on others' public comments and slot-chat messages there.
- Render chat bodies through MessageText: safe web links isolate their tap events from message menus, use the existing native external opener, and wrap anywhere so long invitations stay inside bubbles.

- Keep the shared AuthScreen signup and sign-in modes in one component with inline agreement and a bottom mode link, so native and web entry pages stay consistent without duplicating authentication flows.

- Connect uses private connect-photos attachments and desired-state likes; never store uploaded photo URLs or likes in device storage, so edits, deletion and account cleanup retain ownership.

- Chat seen marks come from chat-seen.ts and SeenMark only: reads are last-opened times per player (match_reads, match_event_reads) written when the chat is on screen, never per-message rows, so receipts stay cheap and private to the chat's players.

- Read receipts render only SeenTick beside message times, never a separate Seen or Seen by line, to keep chats uncluttered.

- Ask yes/no questions with askConfirm (src/lib/confirm.ts, shown by ConfirmHost in the root layout), never window.confirm, and raise notices with sonner's toast; ui/sonner.tsx rewrites technical error text through friendlyError, so players never read database or network wording.
- Pozo and americana structure comes only from pozo-plan.ts (courts, places, rounds, round times) and renders through PozoBoard; capacity stays courts x 4 and ends_at is start plus the chosen length, so the form, event page and tests agree without extra columns.
