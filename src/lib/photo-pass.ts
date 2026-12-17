import { getPhotoPass } from "./photo-pass.functions";
import { setPhotoPass } from "./photo-src";

const STORE = "psm.photo-pass.v1";
type Held = { userId: string; pass: string; until: number };
let held: Held | null = null;

function stored(): Held | null {
  try {
    const value = JSON.parse(localStorage.getItem(STORE) ?? "null") as Held | null;
    return value && typeof value.pass === "string" && typeof value.userId === "string" && typeof value.until === "number" ? value : null;
  } catch { return null; }
}

let lastUserId: string | null = null;
// True once the server issued the pass in this session, so it is known good.
let fresh = false;
let renewing: Promise<void> | null = null;
let renewedAt = 0;

async function fetchPass(userId: string): Promise<void> {
  const issued = await Promise.race([
    getPhotoPass(),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 6000)),
  ]);
  held = { userId, pass: issued.pass, until: issued.until };
  fresh = true;
  setPhotoPass(issued.pass);
  try { localStorage.setItem(STORE, JSON.stringify(held)); } catch { /* private mode */ }
}

/** Makes sure the signed-in player's photo pass is ready before pages draw photos. */
export async function ensurePhotoPass(userId: string): Promise<void> {
  const now = Date.now();
  if (lastUserId !== userId) fresh = false;
  lastUserId = userId;
  if (!held) held = stored();
  if (held && held.userId === userId && held.until > now) { setPhotoPass(held.pass); return; }
  held = null;
  setPhotoPass(null);
  try { await fetchPass(userId); } catch { /* a failed photo asks again through renewPhotoPass */ }
}

/**
 * Called when a photo fails to load. Fetches a pass when none arrived at
 * startup (slow signal) or the saved one was never confirmed by the server,
 * at most once a minute, so photos recover without reopening the app.
 */
export function renewPhotoPass(): Promise<void> {
  const userId = lastUserId;
  if (!userId || fresh) return Promise.resolve();
  if (renewing) return renewing;
  if (Date.now() - renewedAt < 60_000) return Promise.resolve();
  renewedAt = Date.now();
  renewing = fetchPass(userId).catch(() => undefined).finally(() => { renewing = null; });
  return renewing;
}
