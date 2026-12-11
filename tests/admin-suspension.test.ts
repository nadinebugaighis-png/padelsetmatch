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
const { adminFrom } = vi.hoisted(() => ({ adminFrom: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: adminFrom } }));
const { removeWithdrawnPhoto } = vi.hoisted(() => ({ removeWithdrawnPhoto: vi.fn() }));
vi.mock("../src/lib/photo-cleanup.server", () => ({ removeWithdrawnPhoto }));
import { adminSetSuspended, adminClearProfilePhoto, adminDeleteContent } from "../src/lib/admin.functions";

const userId = "00000000-0000-4000-8000-000000000001";
const profileId = "00000000-0000-4000-8000-000000000002";
const rpc = vi.fn();
const eq = vi.fn();
const from = vi.fn();
const maybeSingle = vi.fn();
const invoke = adminSetSuspended as unknown as (input: unknown) => Promise<unknown>;
const context = { supabase: { rpc, from } };

beforeEach(() => {
  vi.clearAllMocks();
  rpc.mockImplementation(async (name: string) => ({ data: name === "is_current_user_admin", error: null }));
  maybeSingle.mockResolvedValue({ data: { id: profileId }, error: null });
  eq.mockReturnValue({ maybeSingle });
  // Model the real RLS behavior: the caller cannot see a suspended profile.
  from.mockReturnValue({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) });
  adminFrom.mockReturnValue({ select: () => ({ eq }) });
});

describe("suspended member photo cleanup", () => {
  it.each(["clear", "delete"])("reads protected photo metadata for %s after verifying admin", async (action) => {
    maybeSingle.mockResolvedValue({ data: { photo_url: "owned-photo", user_id: userId }, error: null });
    const fn = (action === "clear" ? adminClearProfilePhoto : adminDeleteContent) as unknown as (input: unknown) => Promise<unknown>;
    await fn({ context, data: action === "clear" ? { profileId } : { kind: "photo", contentId: profileId } });
    expect(from).not.toHaveBeenCalled();
    expect(adminFrom).toHaveBeenCalledWith("profiles");
    expect(removeWithdrawnPhoto).toHaveBeenCalledWith("owned-photo", userId);
    expect(rpc).toHaveBeenCalledWith(action === "clear" ? "admin_clear_profile_photo" : "admin_delete_content", action === "clear" ? { _profile_id: profileId } : { _kind: "photo", _id: profileId });
  });
});

describe("protected member suspension", () => {
  it.each([true, false])("resolves a member's profile before setting suspend=%s", async (suspend) => {
    await expect(invoke({ context, data: { userId, suspend } })).resolves.toEqual({ ok: true });
    expect(from).not.toHaveBeenCalled();
    expect(adminFrom).toHaveBeenCalledWith("profiles");
    expect(eq).toHaveBeenCalledWith("user_id", userId);
    expect(rpc).toHaveBeenCalledWith("admin_set_suspended", { _profile_id: profileId, _suspend: suspend });
  });
  it("preserves the report action's profile-ID path", async () => {
    await invoke({ context, data: { profileId, suspend: false } });
    expect(from).not.toHaveBeenCalled();
    expect(adminFrom).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledWith("admin_set_suspended", { _profile_id: profileId, _suspend: false });
  });
  it("rejects non-admins before reading or changing a profile", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    await expect(invoke({ context, data: { userId, suspend: false } })).rejects.toThrow("Forbidden");
    expect(from).not.toHaveBeenCalled();
    expect(adminFrom).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledTimes(1);
  });
  it("does not write when the privileged lookup fails", async () => {
    maybeSingle.mockResolvedValue({ data: null, error: { message: "Lookup failed" } });
    await expect(invoke({ context, data: { userId, suspend: false } })).rejects.toThrow("Lookup failed");
    expect(rpc).toHaveBeenCalledTimes(1);
  });
  it("does not change another profile when the member has none", async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });
    await expect(invoke({ context, data: { userId, suspend: false } })).rejects.toThrow("no player profile");
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});