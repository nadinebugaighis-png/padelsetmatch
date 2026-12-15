import { describe, expect, it, vi } from "vitest";
import { ownedConnectPhoto, connectPhotoPath } from "../src/lib/connect-media";
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (data: unknown) => data;
    const builder = {
      middleware: () => builder,
      inputValidator: (validator: typeof validate) => { validate = validator; return builder; },
      handler: (handler: (input: any) => unknown) => (input: any) => handler({ ...input, data: validate(input.data) }),
    }; return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { setConnectPostLike, createConnectPost } from "../src/lib/connect.functions";
const userId = "10000000-0000-4000-8000-000000000001";
const postId = "20000000-0000-4000-8000-000000000001";
const path = `${userId}/${postId}.jpg`;
const callLike = setConnectPostLike as unknown as (input: any) => Promise<any>;
const callCreate = createConnectPost as unknown as (input: any) => Promise<any>;
function setup(error: unknown = null) {
  const eq = vi.fn().mockReturnThis();
  const upsert = vi.fn().mockResolvedValue({ error });
  const query: any = { select: () => query, eq, maybeSingle: async () => ({ data: { id: "my-player" } }), upsert,
    delete: vi.fn(() => query), then: (resolve: any) => resolve({ error }) };
  return { context: { userId, supabase: { from: vi.fn(() => query) } }, query, upsert, eq };
}
describe("community photo ownership", () => {
  it("accepts a photo from the signed-in uploader only", () => {
    expect(ownedConnectPhoto(path, userId)).toBe(true);
    expect(ownedConnectPhoto(path, postId)).toBe(false);
  });
  it("blocks arbitrary URLs and traversal paths", () => {
    expect(connectPhotoPath.safeParse("https://example.com/photo.jpg").success).toBe(false);
    expect(ownedConnectPhoto(`${userId}/../photo.jpg`, userId)).toBe(false);
  });
  it("rejects attaching someone else's photo before posting", async () => {
    const { context } = setup();
    await expect(callCreate({ context, data: { category: "news", title: "Court news", body: "A good game", photoPath: `${postId}/${userId}.jpg` } })).rejects.toThrow("Photo must belong to you");
  });
});
describe("one-tap post likes", () => {
  it("uses the signed-in profile and ignores duplicate likes", async () => {
    const { context, upsert } = setup();
    await callLike({ context, data: { postId, liked: true } });
    expect(upsert).toHaveBeenCalledWith({ post_id: postId, profile_id: "my-player" }, { onConflict: "post_id,profile_id", ignoreDuplicates: true });
  });
  it("undoes only the signed-in player's like", async () => {
    const { context, eq, query } = setup();
    await callLike({ context, data: { postId, liked: false } });
    expect(query.delete).toHaveBeenCalled();
    expect(eq).toHaveBeenCalledWith("post_id", postId);
    expect(eq).toHaveBeenCalledWith("profile_id", "my-player");
  });
  it("surfaces failed saves instead of reporting success", async () => {
    const error = { message: "Permission denied" };
    const { context } = setup(error);
    await expect(callLike({ context, data: { postId, liked: true } })).rejects.toEqual(error);
  });
});
