/**
 * Keeps the newest sign-in when a page reload restores an older copy.
 *
 * The iOS shell injects the sign-in it read from the Keychain at app launch on
 * every page load (including iOS silently reloading the page after the app was
 * in the background). By then the auth client has usually renewed the login, so
 * the launch-time copy holds a refresh token that was already used; sending it
 * again makes the server revoke the whole login and the player is signed out.
 *
 * This guard mirrors every write of the auth key into a backup key the shell
 * never touches, and on page start puts back whichever copy is newer. Sign-out
 * leaves a marker so a stale launch-time copy cannot sign the player back in.
 *
 * Must stay fully self-contained: it is serialised into an inline <head> script
 * that runs before any app module.
 */
export function authStorageGuard(key: string, backupKey: string, storage?: Storage): void {
  try {
    const s: Storage = storage ?? window.localStorage;
    const expiry = (raw: string | null): number => {
      if (!raw) return 0;
      try {
        const v = JSON.parse(raw) as { expires_at?: number; signed_out_at?: number };
        return typeof v.expires_at === "number" ? v.expires_at : 0;
      } catch {
        return 0;
      }
    };
    const issued = (raw: string | null): number => {
      if (!raw) return 0;
      try {
        const v = JSON.parse(raw) as { expires_at?: number; expires_in?: number };
        const at = typeof v.expires_at === "number" ? v.expires_at : 0;
        const ttl = typeof v.expires_in === "number" ? v.expires_in : 3600;
        return at - ttl;
      } catch {
        return 0;
      }
    };
    const signedOutAt = (raw: string | null): number => {
      if (!raw) return 0;
      try {
        const v = JSON.parse(raw) as { signed_out_at?: number };
        return typeof v.signed_out_at === "number" ? v.signed_out_at : 0;
      } catch {
        return 0;
      }
    };

    const proto = Object.getPrototypeOf(s) as Storage;
    const set = proto.setItem;
    const current = s.getItem(key);
    const backup = s.getItem(backupKey);
    const outAt = signedOutAt(backup);

    if (outAt > 0) {
      // Signed out on purpose: drop a restored copy issued before that moment.
      if (current && issued(current) <= outAt) s.removeItem(key);
      else if (current) set.call(s, backupKey, current);
    } else if (backup && expiry(backup) > expiry(current)) {
      // Goes through the (possibly native-wrapped) setItem so the Keychain
      // copy is refreshed to the newest sign-in as well.
      s.setItem(key, backup);
    } else if (current && current !== backup) {
      set.call(s, backupKey, current);
    }

    if (storage) return; // tests check the restore only
    const wrappedSet = proto.setItem;
    const wrappedRemove = proto.removeItem;
    proto.setItem = function (this: Storage, k: string, v: string) {
      wrappedSet.call(this, k, v);
      if (this === s && k === key) set.call(s, backupKey, String(v));
    };
    proto.removeItem = function (this: Storage, k: string) {
      wrappedRemove.call(this, k);
      if (this === s && k === key) {
        set.call(s, backupKey, JSON.stringify({ signed_out_at: Math.floor(Date.now() / 1000) }));
      }
    };
  } catch {
    /* never block page start */
  }
}

export const AUTH_STORAGE_KEY = "sb-wmebassrvhmkixseoige-auth-token";
export const AUTH_BACKUP_KEY = "psm-auth-latest";

export function authStorageGuardScript(): string {
  return `(${authStorageGuard.toString()})(${JSON.stringify(AUTH_STORAGE_KEY)},${JSON.stringify(AUTH_BACKUP_KEY)});`;
}
