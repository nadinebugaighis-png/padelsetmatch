import { eventInArea, feedAreas } from "./feed-areas";
import { genderRuleAllows } from "./match-rules";
import { CLUB_COMMUNITY_VENUES } from "./club-venues";

export type InviteMatch = {
  host_profile_id: string;
  status: string;
  joins_on_playtomic?: boolean | null;
  city?: string | null;
  club_name?: string | null;
  club_address?: string | null;
  gender_rule?: string | null;
};

export type InviteCandidate = {
  id: string;
  first_name?: string | null;
  gender?: string | null;
  locations?: string[] | null;
};

/** Hosts and players already in an open match may help fill the remaining places. */
export function canInviteToMatch(event: InviteMatch, profileId: string, isParticipant: boolean): boolean {
  if (event.status !== "open" || event.joins_on_playtomic) return false;
  return event.host_profile_id === profileId || isParticipant;
}

/** Community suggestions follow the same place rules as Play, plus the match's gender rule. */
export function playerFitsMatchCommunity(event: InviteMatch, player: InviteCandidate): boolean {
  if (!genderRuleAllows(event.gender_rule, player.gender)) return false;
  const areas = feedAreas(player.locations);
  const fold = (value: string) => value.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const clubCommunity = Object.values(CLUB_COMMUNITY_VENUES).find((club) => fold(club.name) === fold(event.club_name ?? ""));
  // A branded club is its own community, not the surrounding neighbourhood.
  if (clubCommunity) return areas.some((area) => fold(area.label) === fold(clubCommunity.name));
  return areas.some((area) => eventInArea(event, area));
}

/** Accent-insensitive name search for the invitation sheet. */
export function inviteNameMatches(name: string | null | undefined, search: string): boolean {
  const fold = (value: string) => value.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const query = fold(search);
  return !query || fold(name ?? "").includes(query);
}
