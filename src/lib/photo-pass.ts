import { getPhotoPass } from "./photo-pass.functions";
import { requestPhotoRetry, setPhotoPass } from "./photo-src";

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
let renewing: Promise<void> | null = null;
let renewedAt = 0;
// Refused photos may ask for a new pass this often. Short enough that photos
// recover within seconds, long enough that a broken connection is not hammered.
export const RENEW_GAP_MS = 10_000;

async function fetchPass(userId: string, waitMs: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const issued = await Promise.race([
      getPhotoPass(),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("timeout")), waitMs); }),
    ]);
    if (lastUserId !== userId) return;
    held = { userId, pass: issued.pass, until: issued.until };
    setPhotoPass(issued.pass);
    try { localStorage.setItem(STORE, JSON.stringify(held)); } catch { /* private mode */ }
  } finally { clearTimeout(timer); }
}

/** Makes sure the signed-in player's photo pass is ready before pages draw photos. */
export async function ensurePhotoPass(userId: string): Promise<void> {
  const now = Date.now();
  lastUserId = userId;
  if (!held) held = stored();
  if (held && held.userId === userId && held.until > now) { setPhotoPass(held.pass); return; }
  held = null;
  setPhotoPass(null);
  // Don't hold the app back for long on weak signal: photos wait for the pass
  // and appear once it lands, so a slow answer keeps going in the background.
  renewedAt = Date.now();
  renewing = fetchPass(userId, 15_000).catch(() => undefined).finally(() => { renewing = null; });
  await Promise.race([renewing, new Promise((resolve) => setTimeout(resolve, 4000))]);
}

/**
 * Called when a photo is refused or drawn without a pass. Fetches a new pass
 * (the saved one may be missing, from an older week or no longer accepted),
 * at most once every few seconds, so photos recover without reopening the app.
 */
export function renewPhotoPass(): Promise<void> {
  const userId = lastUserId;
  if (!userId) return Promise.resolve();
  if (renewing) return renewing;
  if (Date.now() - renewedAt < RENEW_GAP_MS) return Promise.resolve();
  renewedAt = Date.now();
  renewing = fetchPass(userId, 15_000).catch(() => undefined).finally(() => { renewing = null; });
  return renewing;
}

// Coming back to the app (phone unlocked, app reopened from the background) or
// regaining signal: refresh an expired or missing pass, then let photos that
// failed meanwhile try again.
if (typeof window !== "undefined" && typeof document !== "undefined") {
  const wake = () => {
    if (document.visibilityState !== "visible" || !lastUserId) return;
    const valid = held && held.userId === lastUserId && held.until > Date.now();
    void (valid ? Promise.resolve() : renewPhotoPass()).then(requestPhotoRetry);
  };
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("online", wake);
  window.addEventListener("pageshow", wake);
}
