// One wording for padel levels on every card, profile and shared page.
// Numbers and words follow Playtomic's published 0 to 7 scale, so a player's
// number here reads the same as in their Playtomic app. Players pick their own
// number on a scale; it is never computed from results and never moves.
type Tr = (en: string, es: string, fr?: string) => string;

const ORDER = ["just starting", "casual", "intermediate", "advanced", "competitive"];

export const RATING_MIN = 0;
export const RATING_MAX = 7;
export const RATING_STEP = 0.1;

/** Playtomic bands, lowest first: [from, en, es, fr]. */
const BANDS: Array<[number, string, string, string]> = [
  [0, "Initiation", "Iniciación", "Initiation"],
  [1.0, "Beginner", "Principiante", "Débutant"],
  [1.5, "Initiation Intermediate", "Iniciación intermedia", "Initiation intermédiaire"],
  [2.5, "Intermediate", "Intermedio", "Intermédiaire"],
  [3.5, "Intermediate High", "Intermedio alto", "Intermédiaire haut"],
  [4.5, "Intermediate Advanced", "Intermedio avanzado", "Intermédiaire avancé"],
  [5.5, "Competition", "Competición", "Compétition"],
  [6.0, "Professional", "Profesional", "Professionnel"],
];

/** Round to one decimal and keep inside the 0 to 7 scale. */
export function clampRating(n: number): number {
  return Math.min(RATING_MAX, Math.max(RATING_MIN, Math.round(n * 10) / 10));
}

/** Playtomic band word for an exact number, e.g. 3.8 -> "Intermediate High". */
export function ratingWord(rating: number, tr: Tr): string {
  const r = clampRating(rating);
  let band = BANDS[0]!;
  for (const b of BANDS) if (r + 1e-9 >= b[0]) band = b;
  return tr(band[1], band[2], band[3]);
}

/** The level band an exact number belongs to (keeps match rules working). */
export function levelFromRating(rating: number): (typeof ORDER)[number] {
  const r = clampRating(rating);
  if (r < 2.5) return "just starting";
  if (r < 3.5) return "casual";
  if (r < 4.5) return "intermediate";
  if (r < 5.5) return "advanced";
  return "competitive";
}

/** Where the scale starts for a player who only has a level band so far. */
export function ratingForLevel(level: string | null | undefined): number {
  switch (level) {
    case "just starting": return 1.5;
    case "casual": return 3.0;
    case "intermediate": return 4.0;
    case "advanced": return 5.0;
    case "competitive": return 5.5;
    default: return 3.0;
  }
}

export const fmtRating = (n: number) => clampRating(n).toFixed(1);

/** Level band word, in Playtomic wording. */
export function levelName(level: string, tr: Tr): string {
  switch (level) {
    case "just starting": return tr("Initiation", "Iniciación", "Initiation");
    case "casual": return tr("Intermediate", "Intermedio", "Intermédiaire");
    case "intermediate": return tr("Intermediate High", "Intermedio alto", "Intermédiaire haut");
    case "advanced": return tr("Intermediate Advanced", "Intermedio avanzado", "Intermédiaire avancé");
    case "competitive": return tr("Competition", "Competición", "Compétition");
    default: return level;
  }
}

/**
 * A range that starts at the two lowest bands and reaches the advanced band or
 * above welcomes everyone, so it reads "All levels". Narrower ranges read
 * "Intermediate to Intermediate High".
 */
export function levelRangeLabel(min: string | null | undefined, max: string | null | undefined, tr: Tr): string {
  if (!min) return "";
  const hiKey = max ?? min;
  const lo = ORDER.indexOf(min);
  const hi = ORDER.indexOf(hiKey);
  if (lo !== -1 && hi !== -1 && lo <= 1 && hi >= 3) return tr("All levels", "Todos los niveles", "Tous niveaux");
  if (min === hiKey) return levelName(min, tr);
  return `${levelName(min, tr)} ${tr("to", "a", "à")} ${levelName(hiKey, tr)}`;
}

/** Playtomic number span for each level band. */
const RATING: Record<string, [number, number | null]> = {
  "just starting": [0, 2.4],
  casual: [2.5, 3.4],
  intermediate: [3.5, 4.4],
  advanced: [4.5, 5.4],
  competitive: [5.5, null],
};

function span(lo: number, hi: number | null): string {
  if (hi == null) return `${lo.toFixed(1)}+`;
  if (lo === 0) return `0–${hi.toFixed(1)}`;
  return `${lo.toFixed(1)}–${hi.toFixed(1)}`;
}

/** "3.5–4.4" for one band, "5.5+" for competition, "" when unknown. */
export function levelRating(level: string | null | undefined): string {
  const r = level ? RATING[level] : undefined;
  return r ? span(r[0], r[1]) : "";
}

/** Number span covering a match's whole level range, e.g. "3.5–5.4". */
export function levelRangeRating(min: string | null | undefined, max: string | null | undefined): string {
  const lo = min ? RATING[min] : undefined;
  const hi = RATING[max ?? min ?? ""];
  if (!lo || !hi) return "";
  return span(lo[0], hi[1]);
}

/** "Intermedio alto · 3.5–4.4": a level word followed by its band numbers. */
export function withRating(word: string, level: string | null | undefined): string {
  const r = levelRating(level);
  if (!word) return r;
  return r ? `${word} · ${r}` : word;
}

/**
 * Cards and profiles show the chosen number only. Legacy profiles without a
 * chosen number retain their band span, never an invented exact rating.
 */
export function playerLevel(level: string | null | undefined, rating: number | null | undefined, tr: Tr): string {
  if (rating != null && Number.isFinite(Number(rating))) {
    const n = Number(rating);
    return fmtRating(n);
  }
  if (!level) return "";
  return levelRating(level);
}

/**
 * Match-card wording with the number span: "Intermediate to Intermediate High · 2.5–4.4".
 * "All levels" stays plain, since a number there adds nothing.
 */
export function levelRangeWithRating(min: string | null | undefined, max: string | null | undefined, tr: Tr): string {
  const words = levelRangeLabel(min, max, tr);
  if (!words) return "";
  if (words === tr("All levels", "Todos los niveles", "Tous niveaux")) return words;
  const r = levelRangeRating(min, max);
  return r ? `${words} · ${r}` : words;
}

// ---------- Exact match ranges ("2.7 to 3.6") ----------

/** What a match stores about its level: the five-band pair, plus exact numbers when the host chose them. */
export type MatchLevel = {
  level_min?: string | null;
  level_max?: string | null;
  level_lo?: number | string | null;
  level_hi?: number | string | null;
};

/** The host's exact numbers, or null when the match only has bands. */
export function exactRange(m: MatchLevel): [number, number] | null {
  if (m.level_lo == null || m.level_hi == null) return null;
  const lo = Number(m.level_lo);
  const hi = Number(m.level_hi);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null;
  return [clampRating(Math.min(lo, hi)), clampRating(Math.max(lo, hi))];
}

/**
 * What to save for a chosen range. The whole scale means everyone is welcome,
 * so it saves no numbers. The bands always follow the numbers, which keeps
 * alerts, guest joins and filters working for exact ranges.
 */
export function matchLevelFields(lo: number, hi: number): {
  level_min: string; level_max: string; level_lo: number | null; level_hi: number | null;
} {
  const a = clampRating(Math.min(lo, hi));
  const b = clampRating(Math.max(lo, hi));
  if (a <= RATING_MIN && b >= RATING_MAX) {
    return { level_min: "just starting", level_max: "competitive", level_lo: null, level_hi: null };
  }
  return { level_min: levelFromRating(a), level_max: levelFromRating(b), level_lo: a, level_hi: b };
}

/** Where the two thumbs start when a match is opened for editing. */
export function matchLevelStart(m: MatchLevel): [number, number] {
  const exact = exactRange(m);
  if (exact) return exact;
  const lo = m.level_min ? RATING[m.level_min] : undefined;
  const hi = RATING[m.level_max ?? m.level_min ?? ""];
  const loIdx = ORDER.indexOf(m.level_min ?? "");
  const hiIdx = ORDER.indexOf(m.level_max ?? m.level_min ?? "");
  if (!lo || !hi || (loIdx <= 1 && hiIdx >= 3)) return [RATING_MIN, RATING_MAX];
  return [lo[0], hi[1] ?? RATING_MAX];
}

/** Band words for two exact numbers: "Intermediate to Intermediate High". */
export function rangeWords(lo: number, hi: number, tr: Tr): string {
  if (lo <= RATING_MIN && hi >= RATING_MAX) return tr("All levels", "Todos los niveles", "Tous niveaux");
  const a = ratingWord(lo, tr);
  const b = ratingWord(hi, tr);
  return a === b ? a : `${a} ${tr("to", "a", "à")} ${b}`;
}

/** "2.7–3.6" */
export const rangeNumbers = (lo: number, hi: number) => `${fmtRating(lo)}–${fmtRating(hi)}`;

/** One line for cards and pages: exact numbers when the host chose them, else the band wording. */
export function matchLevelLabel(m: MatchLevel, tr: Tr): string {
  const exact = exactRange(m);
  if (!exact) return levelRangeWithRating(m.level_min, m.level_max, tr);
  return `${rangeWords(exact[0], exact[1], tr)} · ${rangeNumbers(exact[0], exact[1])}`;
}

/** Whether a player's own number sits inside a match's exact range (null when either is unknown). */
export function ratingInMatch(m: MatchLevel, rating: number | null | undefined): boolean | null {
  const exact = exactRange(m);
  if (!exact || rating == null || !Number.isFinite(Number(rating))) return null;
  const r = clampRating(Number(rating));
  return r >= exact[0] && r <= exact[1];
}
