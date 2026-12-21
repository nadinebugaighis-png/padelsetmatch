// Keeps what a brand-new player has typed on the signup page on this device,
// so closing the app, reopening it from a link or switching between Apple and
// email sign-in never makes them start again. It is removed once the profile
// is saved, and ignored after a week.

export type OnboardingDraft = {
  savedAt: number;
  userId?: string;
  first_name?: string;
  age?: number | null;
  bracket?: readonly [number, number] | null;
  gender?: string;
  genderCustom?: string;
  nationality?: string;
  nationality2?: string;
  locations?: string[];
  languages?: string[];
  level?: string;
  levelRating?: number | null;
  bio?: string;
  availability?: string[];
  courtSide?: string;
  freeCourt?: boolean;
  freeCourtNote?: string;
  padelStyle?: string[];
  /** Only reused by the account that uploaded it. */
  photoUrl?: string | null;
};

const KEY = "padelmatch:onboarding-draft:v1";
export const ONBOARDING_DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** True when the draft holds something the player actually entered. */
export function draftHasContent(d: OnboardingDraft | null): boolean {
  if (!d) return false;
  return !!(d.first_name?.trim() || d.gender || d.level || d.bracket || d.bio?.trim()
    || d.locations?.length || d.languages?.length || d.availability?.length || d.padelStyle?.length
    || (d.nationality && d.nationality !== "__none__"));
}

/** Reads a stored draft, dropping anything unreadable, empty or older than a week. */
export function parseOnboardingDraft(raw: string | null, now: number): OnboardingDraft | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as OnboardingDraft | null;
    if (!d || typeof d !== "object" || typeof d.savedAt !== "number") return null;
    if (now - d.savedAt > ONBOARDING_DRAFT_MAX_AGE_MS) return null;
    return draftHasContent(d) ? d : null;
  } catch { return null; }
}

/** A photo belongs to the account that uploaded it, never to another sign-in on the same phone. */
export function draftPhotoFor(d: OnboardingDraft | null, userId: string | null | undefined): string | null {
  if (!d?.photoUrl || !userId || d.userId !== userId) return null;
  return d.photoUrl;
}

export function loadOnboardingDraft(): OnboardingDraft | null {
  if (typeof window === "undefined") return null;
  try { return parseOnboardingDraft(window.localStorage.getItem(KEY), Date.now()); } catch { return null; }
}

export function saveOnboardingDraft(d: Omit<OnboardingDraft, "savedAt">) {
  if (typeof window === "undefined") return;
  try {
    const full: OnboardingDraft = { ...d, savedAt: Date.now() };
    if (!draftHasContent(full)) return;
    window.localStorage.setItem(KEY, JSON.stringify(full));
  } catch { /* storage full or blocked: the form still works */ }
}

export function clearOnboardingDraft() {
  if (typeof window === "undefined") return;
  try { window.localStorage.removeItem(KEY); } catch { /* ignore */ }
}
