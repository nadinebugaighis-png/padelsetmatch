// The structure of a pozo or americana, worked out from the courts and the time
// available. Numbers follow how clubs run them: four players a court, short
// rounds with a few minutes to change courts, everyone plays every round.
export const PLAYERS_PER_COURT = 4;
export const MIN_COURTS = 2;
export const MAX_COURTS = 12;
export const ROUND_MINUTES = 15;
export const CHANGE_MINUTES = 3;
export const EVENT_LENGTHS = [90, 120, 150] as const;

export type StructuredFormat = "pozo" | "americana";

/** Pozos and americanas get a generated structure; leagues and tournaments do not. */
export function structuredFormat(format: string): StructuredFormat | null {
  return format === "pozo" || format === "americana" ? format : null;
}

export function clampCourts(n: number): number {
  if (!Number.isFinite(n)) return 4;
  return Math.max(MIN_COURTS, Math.min(MAX_COURTS, Math.round(n)));
}

export function courtsForCapacity(capacity: number): number {
  return clampCourts(capacity / PLAYERS_PER_COURT);
}

/** Rounds that fit, counting the change of courts between them (not after the last). */
export function roundsThatFit(minutes: number): number {
  const fit = Math.floor((minutes + CHANGE_MINUTES) / (ROUND_MINUTES + CHANGE_MINUTES));
  return Math.max(3, Math.min(10, fit));
}

/** Event length from its start and end, falling back to two hours. */
export function eventMinutes(startsAt: string, endsAt: string | null | undefined): number {
  if (!endsAt) return 120;
  const minutes = Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000);
  return minutes >= 60 && minutes <= 300 ? minutes : 120;
}

export type PozoPlan = {
  courts: number;
  places: number;
  rounds: number;
  roundMinutes: number;
  changeMinutes: number;
  /** Courts that already have four players. */
  readyCourts: number;
  /** Players still needed to complete the court being filled; 0 when full. */
  toNextCourt: number;
  /** Two full courts are the minimum for courts to move. */
  canPlay: boolean;
  full: boolean;
};

export function pozoPlan(input: { capacity: number; signedUp: number; minutes: number }): PozoPlan {
  const courts = courtsForCapacity(input.capacity);
  const places = courts * PLAYERS_PER_COURT;
  const signedUp = Math.max(0, Math.min(places, Math.floor(input.signedUp)));
  const readyCourts = Math.floor(signedUp / PLAYERS_PER_COURT);
  const full = signedUp >= places;
  return {
    courts,
    places,
    rounds: roundsThatFit(input.minutes),
    roundMinutes: ROUND_MINUTES,
    changeMinutes: CHANGE_MINUTES,
    readyCourts,
    toNextCourt: full ? 0 : PLAYERS_PER_COURT - (signedUp % PLAYERS_PER_COURT),
    canPlay: readyCourts >= MIN_COURTS,
    full,
  };
}

/** Start time of each round. */
export function roundStarts(startsAt: string, rounds: number): Date[] {
  const first = new Date(startsAt).getTime();
  return Array.from({ length: rounds }, (_, i) => new Date(first + i * (ROUND_MINUTES + CHANGE_MINUTES) * 60000));
}

/** Players in sign-up order, four to a court, with empty places left as null. */
export function seatsByCourt<T>(players: T[], courts: number): Array<Array<T | null>> {
  return Array.from({ length: courts }, (_, court) =>
    Array.from({ length: PLAYERS_PER_COURT }, (_, seat) => players[court * PLAYERS_PER_COURT + seat] ?? null),
  );
}
