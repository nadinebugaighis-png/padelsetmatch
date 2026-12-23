export type HomeMatch = {
  id: string;
  starts_at: string;
  status: string;
  iAmParticipant?: boolean;
};

/** Uses the feed's involvement flag, which excludes unclaimed house-game hosts. */
export function homeUpcomingMatches<T extends HomeMatch>(events: T[], now = Date.now()): T[] {
  return events.filter((e) => e.iAmParticipant && e.status !== "cancelled" && Date.parse(e.starts_at) > now)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
}