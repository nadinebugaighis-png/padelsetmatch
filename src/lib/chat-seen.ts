// Read receipts shared by private conversations and match group chats.
// A message counts as seen by a player once they opened the chat at or after it was sent.
export type ChatReader = { profile_id: string; first_name: string | null; last_read_at: string | null };

export function seenBy(messageAt: string, readers: ChatReader[]): ChatReader[] {
  const sent = Date.parse(messageAt);
  if (Number.isNaN(sent)) return [];
  return readers.filter((r) => {
    if (!r.last_read_at) return false;
    const read = Date.parse(r.last_read_at);
    return !Number.isNaN(read) && read >= sent;
  });
}

/** Double tick only when every other player in the chat has opened it since the message. */
export function seenByEveryone(messageAt: string, readers: ChatReader[]): boolean {
  return readers.length > 0 && seenBy(messageAt, readers).length === readers.length;
}

/** Names of the players who have seen a message, for the quiet line under my latest message. */
export function seenNames(messageAt: string, readers: ChatReader[]): string[] {
  return seenBy(messageAt, readers).map((r) => (r.first_name ?? "").trim()).filter((n) => n.length > 0);
}
