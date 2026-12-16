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

/** Makes sure the signed-in player's photo pass is ready before pages draw photos. */
export async function ensurePhotoPass(userId: string): Promise<void> {
  const now = Date.now();
  if (!held) held = stored();
  if (held && held.userId === userId && held.until > now) { setPhotoPass(held.pass); return; }
  held = null;
  setPhotoPass(null);
  try {
    const fresh = await Promise.race([
      getPhotoPass(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 6000)),
    ]);
    held = { userId, pass: fresh.pass, until: fresh.until };
    setPhotoPass(fresh.pass);
    try { localStorage.setItem(STORE, JSON.stringify(held)); } catch { /* private mode */ }
  } catch { /* photos fall back to the court drawing until the next page */ }
}
