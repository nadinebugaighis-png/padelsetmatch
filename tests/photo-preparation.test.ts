import { afterEach, describe, expect, it, vi } from "vitest";
import { schedulePhotoThumbnails } from "../src/lib/photo-delivery.server";

const mocks = vi.hoisted(() => ({
  eligible: vi.fn(), download: vi.fn(), remove: vi.fn(),
}));
vi.mock("@/integrations/supabase/client.server", () => {
  const query = {
    select: () => query, eq: () => query, is: () => query, neq: () => query,
    maybeSingle: mocks.eligible,
  };
  return { supabaseAdmin: {
    from: () => query,
    storage: { from: () => ({ download: mocks.download, remove: mocks.remove }) },
  } };
});
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe("post-save photo preparation", () => {
  it("prepares all three sizes through the request background lifetime", async () => {
    vi.stubEnv("SUPABASE_URL", "https://storage.test");
    mocks.eligible.mockResolvedValue({ data: { id: "player" }, error: null });
    mocks.download.mockResolvedValue({ data: new Blob(["ready"], { type: "image/webp" }) });
    const waitUntil = vi.fn<(task: Promise<unknown>) => void>();
    schedulePhotoThumbnails(Object.assign(new Request("https://app.test/save"), { waitUntil }), "https://storage.test/storage/v1/object/sign/padel-photos/owner/photo.jpg?token=t", "owner");
    expect(waitUntil).toHaveBeenCalledOnce();
    expect(mocks.download).not.toHaveBeenCalled();
    await waitUntil.mock.calls[0]?.[0];
    expect(mocks.download.mock.calls.map((args) => args[0])).toEqual([
      "owner/photo.jpg.w240", "owner/photo.jpg.w480", "owner/photo.jpg.w800",
    ]);
  });

  it("never prepares another owner's upload", async () => {
    vi.stubEnv("SUPABASE_URL", "https://storage.test");
    const waitUntil = vi.fn<(task: Promise<unknown>) => void>();
    schedulePhotoThumbnails(Object.assign(new Request("https://app.test/save"), { waitUntil }), "https://storage.test/storage/v1/object/sign/padel-photos/other/photo.jpg?token=t", "owner");
    await waitUntil.mock.calls[0]?.[0];
    expect(mocks.eligible).not.toHaveBeenCalled();
    expect(mocks.download).not.toHaveBeenCalled();
  });
});