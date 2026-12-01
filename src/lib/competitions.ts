import { supabase } from "@/integrations/supabase/client";

export const COMPETITION_FORMATS = ["americana", "pozo", "tournament", "league", "charity"] as const;
export type CompetitionFormat = (typeof COMPETITION_FORMATS)[number];

/** Matches the existing organiser/admin update policy. */
export function canEditCompetition(creatorId: string, viewerId: string | null, isAdmin: boolean): boolean {
  return isAdmin || (viewerId !== null && creatorId === viewerId);
}

/** The private event chat is for its organiser and players who actually joined. */
export function canUseCompetitionChat(
  c: { creator_profile_id: string; hosted: boolean | null | undefined; in_app_signup?: boolean | null },
  viewerId: string | null,
  joined: boolean,
): boolean {
  return canRegisterInApp(c) && viewerId !== null && (joined || c.creator_profile_id === viewerId);
}

type Tr = (en: string, es: string, fr?: string) => string;

export function formatLabel(f: string, tr: Tr): string {
  switch (f) {
    case "pozo": return tr("Pozo", "Pozo", "Pozo");
    case "tournament": return tr("Tournament", "Torneo", "Tournoi");
    case "league": return tr("League", "Liga", "Ligue");
    case "charity": return tr("Charity cup", "Copa benéfica", "Coupe caritative");
    default: return tr("Americana", "Americana", "Americana");
  }
}

/** Upcoming / happening now / past, from start and optional end. */
export function competitionPhase(startsAt: string, endsAt: string | null, now = new Date()): "upcoming" | "live" | "past" {
  const start = new Date(startsAt).getTime();
  const end = endsAt ? new Date(endsAt).getTime() : start + 5 * 60 * 60 * 1000;
  const t = now.getTime();
  if (t < start) return "upcoming";
  if (t <= end) return "live";
  return "past";
}

export async function myProfileId(): Promise<string | null> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: p } = await supabase.from("profiles").select("id").eq("user_id", data.user.id).maybeSingle();
  return p?.id ?? null;
}

/** PadelSetMatch-hosted competitions and those whose organiser turned on in-app sign-up take sign-ups here; the rest are announcements. */
export function canRegisterInApp(c: { hosted: boolean | null | undefined; in_app_signup?: boolean | null }): boolean {
  return c.hosted === true || c.in_app_signup === true;
}

export function competitionSignupsClosed(c: { signup_closed_at?: string | null }): boolean {
  return c.signup_closed_at != null;
}

/** New players may join only while sign-ups are open and a place remains. Existing players may still leave. */
export function canJoinCompetition(
  c: { hosted: boolean | null | undefined; in_app_signup?: boolean | null; signup_closed_at?: string | null; capacity: number },
  total: number,
): boolean {
  return canRegisterInApp(c) && !competitionSignupsClosed(c) && total < c.capacity;
}

/** Organisers pick a player limit between 4 and 128 (the database enforces the same range). */
export function clampCompetitionCapacity(n: number): number {
  if (!Number.isFinite(n)) return 16;
  return Math.max(4, Math.min(128, Math.round(n)));
}

/** Invite message for WhatsApp and the share sheet. */
export function competitionInviteText(title: string, club: string, tr: Tr): string {
  return tr(`Join me at ${title} (${club}) on PadelSetMatch`, `Apúntate a ${title} (${club}) en PadelSetMatch`, `Rejoins-moi à ${title} (${club}) sur PadelSetMatch`);
}

/** Keeps organiser links to https pages only. */
export function safeSignupUrl(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    u.protocol = "https:";
    return u.toString().slice(0, 500);
  } catch { return null; }
}

/** Only real WhatsApp group or chat links (chat.whatsapp.com, wa.me) are accepted. */
export function safeWhatsAppUrl(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (host !== "chat.whatsapp.com" && host !== "wa.me") return null;
    if (u.pathname.length < 2) return null;
    const out = `https://${host}${u.pathname}${u.search}`;
    return /^https:\/\/(chat\.whatsapp\.com|wa\.me)\/[A-Za-z0-9_\-/?=&.%+]{1,300}$/.test(out) ? out : null;
  } catch { return null; }
}
