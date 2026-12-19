import { describe, expect, it } from "vitest";
import { photoRetrySrc, photoSrc, setPhotoPass } from "./photo-src";

describe("photoSrc", () => {
  it("routes saved player photos through the small 240px version", () => {
    const url = "https://x.supabase.co/storage/v1/object/sign/padel-photos/u/photo-1.jpeg?token=t";
    expect(photoSrc(url, 240)).toBe(`/api/public/photo?w=240&u=${encodeURIComponent(url)}`);
  });
  it("leaves non-player pictures alone", () => {
    expect(photoSrc("https://lh3.googleusercontent.com/a/abc", 240)).toBe("https://lh3.googleusercontent.com/a/abc");
  });
  it("retries with the newest viewing pass, replacing a missing or older one", () => {
    try {
      setPhotoPass("new-pass");
      expect(photoRetrySrc("/api/public/photo?w=240&u=x", 1)).toBe("/api/public/photo?w=240&u=x&v=new-pass&retry=1");
      expect(photoRetrySrc("/api/public/photo?w=240&u=x&v=old-pass", 2)).toBe("/api/public/photo?w=240&u=x&v=new-pass&retry=2");
      expect(photoRetrySrc("/api/public/photo?w=240&u=x", 3)).toBeUndefined();
    } finally { setPhotoPass(null); }
  });
});

describe("photo recovery", () => {
  it("adds the newest pass to an address built before it arrived", async () => {
    const { withCurrentPass } = await import("./photo-src");
    try {
      setPhotoPass("p2");
      expect(withCurrentPass("/api/public/photo?w=240&u=x")).toBe("/api/public/photo?w=240&u=x&v=p2");
      expect(withCurrentPass("/api/public/photo?w=240&u=x&v=p1")).toBe("/api/public/photo?w=240&u=x&v=p2");
      expect(withCurrentPass("https://lh3.googleusercontent.com/a")).toBe("https://lh3.googleusercontent.com/a");
    } finally { setPhotoPass(null); }
  });
  it("gives a failed photo a fresh pair of retries when the app comes back", async () => {
    const { photoRoundSrc } = await import("./photo-src");
    try {
      setPhotoPass("p");
      expect(photoRoundSrc("/api/public/photo?w=240&u=x&retry=2", 1)).toBe("/api/public/photo?w=240&u=x&v=p&retry=r1");
      expect(photoRetrySrc("/api/public/photo?w=240&u=x", 1, 1)).toBe("/api/public/photo?w=240&u=x&v=p&retry=r1-1");
      expect(photoRetrySrc("/api/public/photo?w=240&u=x", 3, 1)).toBeUndefined();
    } finally { setPhotoPass(null); }
  });
  it("tells waiting photos when a pass arrives, and when the app wakes", async () => {
    const { onPhotoRetry, requestPhotoRetry } = await import("./photo-src");
    let calls = 0;
    const stop = onPhotoRetry(() => { calls += 1; });
    try {
      setPhotoPass("a");
      setPhotoPass("a"); // unchanged pass: no extra round
      requestPhotoRetry();
      expect(calls).toBe(2);
      stop();
      requestPhotoRetry();
      expect(calls).toBe(2);
    } finally { setPhotoPass(null); }
  });
});
