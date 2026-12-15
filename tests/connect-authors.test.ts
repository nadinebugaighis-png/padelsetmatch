import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (data: unknown) => data;
    const builder = {
      middleware: () => builder,
      inputValidator: (validator: typeof validate) => { validate = validator; return builder; },
      handler: (handler: (input: unknown) => unknown) => (input: { data: unknown; context: unknown }) => handler({ ...input, data: validate(input.data) }),
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { listConnectPosts, listConnectComments } from "../src/lib/connect.functions";

const postId = "00000000-0000-4000-8000-000000000001";
const comment = { id: "comment", post_id: postId, author_profile_id: "max", body: "My racket", created_at: "2026-12-10T17:17:00Z" };
const max = { id: "max", first_name: "Max v.T", photo_url: "saved-photo", zone: "Berlin", locations: ["Germany | Berlin | Charlottenburg"] };
let authors: typeof max[];
let authorError: null | { message: string };
const profileIds = vi.fn();
const context = { supabase: { rpc: async () => ({ data: [], error: null }), from: (table: string) => {
  let ids: string[] = [];
  const query: any = {
    select: () => query, order: () => query, limit: () => query, eq: () => query,
    in: (_key: string, values: string[]) => { ids = values; if (table === "profiles") profileIds(values); return query; },
    then: (resolve: (value: unknown) => void) => resolve({
      data: table === "connect_posts" ? [{ id: postId, author_profile_id: "nadine" }]
        : table === "connect_comments" ? [comment]
        : authors.filter((author) => ids.includes(author.id)),
      error: table === "profiles" ? authorError : null,
    }),
  };
  return query;
} } };
const feed = listConnectPosts as unknown as (input: unknown) => Promise<any[]>;
const thread = listConnectComments as unknown as (input: unknown) => Promise<any[]>;

beforeEach(() => { authors = [max]; authorError = null; vi.clearAllMocks(); });

describe("community comment authors", () => {
  it("loads commenters who did not write the post, including name, photo and city", async () => {
    const result = await feed({ context, data: {} });
    expect(profileIds).toHaveBeenCalledWith(["nadine", "max"]);
    expect(result[0].latest_comments[0].author).toEqual({ first_name: "Max v.T", photo_url: "saved-photo", city: "Berlin" });
  });
  it("uses the same identity and city in the full comment list", async () => {
    const result = await thread({ context, data: { postId } });
    expect(result[0].author).toEqual({ first_name: "Max v.T", photo_url: "saved-photo", city: "Berlin" });
  });
  it("falls back to the saved zone for legacy profiles without locations", async () => {
    authors = [{ ...max, locations: [] }];
    expect((await feed({ context, data: {} }))[0].latest_comments[0].author.city).toBe("Berlin");
  });
  it("preserves privacy when the profile is unavailable", async () => {
    authors = [];
    expect((await feed({ context, data: {} }))[0].latest_comments[0].author).toBeNull();
    expect((await thread({ context, data: { postId } }))[0].author).toBeNull();
  });
  it("reports lookup failures instead of silently presenting anonymous commenters", async () => {
    authorError = { message: "Profile lookup failed" };
    await expect(feed({ context, data: {} })).rejects.toEqual(authorError);
    await expect(thread({ context, data: { postId } })).rejects.toEqual(authorError);
  });
});