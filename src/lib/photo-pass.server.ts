// A viewing pass proves which signed-in player is asking for a photo. Picture
// tags cannot send a sign-in header, so the pass travels in the photo address.
// It is tied to one account and one calendar week, so each photo keeps a
// stable address (and stays cached on the device) for the whole week.
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const encoder = new TextEncoder();

export function photoPassSecret(): string {
  return process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
}

async function passKey(secret: string) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

const message = (userId: string, week: number) => encoder.encode(`photo-pass:v1:${userId.toLowerCase()}:${week}`);
const toHex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");

export async function issuePhotoPass(userId: string, secret = photoPassSecret(), now = Date.now()) {
  if (!secret || !UUID.test(userId)) throw new Error("Photo pass unavailable");
  const week = Math.floor(now / WEEK_MS);
  const signature = await crypto.subtle.sign("HMAC", await passKey(secret), message(userId, week));
  return { pass: `${userId.toLowerCase()}.${week}.${toHex(signature)}`, until: (week + 1) * WEEK_MS };
}

/** Returns the account the pass belongs to, or null when it is forged or older than last week. */
export async function readPhotoPass(pass: string | null | undefined, secret = photoPassSecret(), now = Date.now()): Promise<string | null> {
  if (!pass || !secret || pass.length > 200) return null;
  const [userId, weekText, hex, extra] = pass.split(".");
  if (extra !== undefined || !userId || !UUID.test(userId) || !/^\d{1,8}$/.test(weekText ?? "") || !/^[0-9a-f]{64}$/.test(hex ?? "")) return null;
  const week = Number(weekText);
  const current = Math.floor(now / WEEK_MS);
  if (week !== current && week !== current - 1) return null;
  const signature = new Uint8Array(hex!.match(/../g)!.map((pair) => parseInt(pair, 16)));
  const valid = await crypto.subtle.verify("HMAC", await passKey(secret), signature, message(userId, week));
  return valid ? userId.toLowerCase() : null;
}
