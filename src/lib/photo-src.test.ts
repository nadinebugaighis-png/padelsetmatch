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
