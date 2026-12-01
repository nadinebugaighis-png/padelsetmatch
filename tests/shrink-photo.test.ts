import { afterEach, describe, expect, it, vi } from "vitest";
import { shrinkPhoto } from "../src/lib/shrink-photo";

afterEach(() => vi.unstubAllGlobals());

describe("photo upload compression", () => {
  it("keeps a small JPEG without needless re-encoding", async () => {
    const file = new File(["jpeg"], "photo.jpg", { type: "image/jpeg" });
    expect(await shrinkPhoto(file)).toBe(file);
  });

  it("rejects a non-photo file", async () => {
    await expect(shrinkPhoto(new File(["text"], "file.txt", { type: "text/plain" }))).rejects.toThrow("Please choose a photo file");
  });

  it("converts a large PNG to an 1800px JPEG before upload", async () => {
    const canvas = { width: 0, height: 0, getContext: () => ({ drawImage: vi.fn() }), toBlob: (done: (blob: Blob) => void) => done(new Blob(["compressed"], { type: "image/jpeg" })) };
    vi.stubGlobal("Image", class {
      naturalWidth = 3600;
      naturalHeight = 2400;
      onload?: () => void;
      set src(_value: string) { this.onload?.(); }
    });
    vi.stubGlobal("document", { createElement: () => canvas });
    const compressed = await shrinkPhoto(new File([new Uint8Array(3 * 1024 * 1024)], "phone.png", { type: "image/png" }));
    expect(compressed.type).toBe("image/jpeg");
    expect(compressed.size).toBeLessThan(3 * 1024 * 1024);
    expect(canvas.width).toBe(1800);
    expect(canvas.height).toBe(1200);
  });
});