/** The how-it-works guide is a first-days welcome: an account older than this never gets it unasked. */
export const GUIDE_NEW_ACCOUNT_DAYS = 3;

export function isNewAccount(createdAt: string | null | undefined, now: Date = new Date()): boolean {
  if (!createdAt) return false;
  const created = Date.parse(createdAt);
  if (Number.isNaN(created)) return false;
  return now.getTime() - created < GUIDE_NEW_ACCOUNT_DAYS * 86_400_000;
}
