import { describe, expect, it } from "vitest";
import { authStorageGuard } from "./auth-storage-guard";

class MemStorage {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, String(v)); }
  removeItem(k: string) { this.data.delete(k); }
}
const K = "auth";
const B = "backup";
const session = (expiresAt: number, token: string) =>
  JSON.stringify({ expires_at: expiresAt, expires_in: 3600, refresh_token: token });

function run(store: MemStorage) {
  authStorageGuard(K, B, store as unknown as Storage);
}

describe("auth storage guard", () => {
  it("puts back the newer sign-in when a reload restored an older, already used one", () => {
    const s = new MemStorage();
    s.setItem(K, session(1000, "old-used"));
    s.setItem(B, session(5000, "newest"));
    run(s);
    expect(JSON.parse(s.getItem(K)!).refresh_token).toBe("newest");
  });

  it("keeps the current sign-in when it is the newest and backs it up", () => {
    const s = new MemStorage();
    s.setItem(K, session(5000, "newest"));
    s.setItem(B, session(1000, "older"));
    run(s);
    expect(JSON.parse(s.getItem(K)!).refresh_token).toBe("newest");
    expect(JSON.parse(s.getItem(B)!).refresh_token).toBe("newest");
  });

  it("restores the sign-in when the page storage lost it", () => {
    const s = new MemStorage();
    s.setItem(B, session(5000, "newest"));
    run(s);
    expect(JSON.parse(s.getItem(K)!).refresh_token).toBe("newest");
  });

  it("does not sign a player back in with a copy from before they signed out", () => {
    const s = new MemStorage();
    s.setItem(K, session(5000, "stale")); // issued at 1400
    s.setItem(B, JSON.stringify({ signed_out_at: 2000 }));
    run(s);
    expect(s.getItem(K)).toBeNull();
  });

  it("keeps a new sign-in made after signing out", () => {
    const s = new MemStorage();
    s.setItem(K, session(9000, "fresh")); // issued at 5400
    s.setItem(B, JSON.stringify({ signed_out_at: 2000 }));
    run(s);
    expect(JSON.parse(s.getItem(K)!).refresh_token).toBe("fresh");
    expect(JSON.parse(s.getItem(B)!).refresh_token).toBe("fresh");
  });
});
