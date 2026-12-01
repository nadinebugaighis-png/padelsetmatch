import { describe, expect, it, vi } from "vitest";
import { checkedThumbnail, photoCacheKey, PHOTO_DEVICE_CACHE } from "../src/lib/photo-delivery.server";

describe("privacy-safe thumbnail cache", () => {
  const key = new Request("https://example.com/__private-photo-cache/test/240");

  it("refuses withdrawn photos even when the edge already has their bytes", async () => {
    const cache = { match: vi.fn(async () => new Response("saved photo")), put: vi.fn() };
    const load = vi.fn();
    const result = await checkedThumbnail(async () => false, load, key, cache);
    expect(result?.status).toBe(404);
    expect(result?.headers.get("Cache-Control")).toBe("no-store");
    expect(cache.match).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
  });

  it("checks eligibility on each cache hit and returns private browser caching", async () => {
    const allowed = vi.fn(async () => true);
    const load = vi.fn();
    const cache = { match: vi.fn(async () => new Response("small photo", { headers: { "Cache-Control": "public, max-age=604800" } })), put: vi.fn() };
    const result = await checkedThumbnail(allowed, load, key, cache);
    expect(allowed).toHaveBeenCalledOnce();
    expect(result?.headers.get("Cache-Control")).toBe(PHOTO_DEVICE_CACHE);
    expect(await result?.text()).toBe("small photo");
    expect(load).not.toHaveBeenCalled();
  });

  it("stores only an internal edge copy and keeps the returned response private", async () => {
    const cache = { match: vi.fn(async () => undefined), put: vi.fn(async (_key: RequestInfo | URL, _response: Response) => undefined) };
    const waitUntil = vi.fn();
    const result = await checkedThumbnail(async () => true, async () => new Blob(["thumbnail"], { type: "image/webp" }), key, cache, Object.assign(new Request("https://example.com"), { waitUntil }));
    expect(result?.headers.get("Cache-Control")).toBe("private, max-age=604800");
    expect(cache.put.mock.calls[0]?.[1]?.headers.get("Cache-Control")).toBe("public, max-age=604800");
    expect(waitUntil).toHaveBeenCalledOnce();
  });

  it("bypasses edge bytes for a retry without bypassing eligibility", async () => {
    const cache = { match: vi.fn(), put: vi.fn(async () => undefined) };
    const allowed = vi.fn(async () => true);
    const load = vi.fn(async () => new Blob(["retry"]));
    await checkedThumbnail(allowed, load, key, cache, undefined, true);
    expect(allowed).toHaveBeenCalledOnce();
    expect(cache.match).not.toHaveBeenCalled();
    expect(load).toHaveBeenCalledOnce();
  });

  it("keeps cache keys opaque and changes them for replaced photos and sizes", async () => {
    const a = await photoCacheKey("https://example.com", "https://storage.test/a.jpg?token=private", 240);
    const b = await photoCacheKey("https://example.com", "https://storage.test/b.jpg?token=private", 240);
    const c = await photoCacheKey("https://example.com", "https://storage.test/a.jpg?token=private", 480);
    expect(a.url).not.toContain("token");
    expect(a.url).not.toBe(b.url);
    expect(a.url).not.toBe(c.url);
    expect((await photoCacheKey("https://example.com", "https://storage.test/a.jpg?token=private", 240)).url).toBe(a.url);
  });
});