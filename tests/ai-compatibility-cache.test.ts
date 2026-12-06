import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  qa: [] as Array<{ profile_id: string; question: string; answer: string }>,
  cached: { score: 76, blurb: "Saved court read", model_version: "v16-en-padel|padel|3x3" },
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (data: unknown) => data;
    const builder = {
      middleware: () => builder,
      inputValidator: (validator: typeof validate) => { validate = validator; return builder; },
      handler: (handler: (input: unknown) => unknown) => (input: { data?: unknown; context: unknown }) => handler({ ...input, data: validate(input.data) }),
    };
    return builder;
  },
}));
vi.mock("@tanstack/react-start/server", () => ({ getRequest: vi.fn() }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/clean-headline", () => ({ tidyHeadline: (value: string) => value }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => chain({ data: mocks.qa, error: null }) },
}));
import { getAiCompatibility, submitQaAnswer } from "../src/lib/app.functions";

function chain(result: unknown) {
  const query: Record<string, unknown> = {};
  for (const method of ["select", "eq", "in", "or", "order"]) query[method] = () => query;
  for (const method of ["maybeSingle", "limit"]) query[method] = async () => result;
  return query;
}
const me = { id: "00000000-0000-4000-8000-000000000001", intents: ["padel"] };
const other = { id: "00000000-0000-4000-8000-000000000002", intents: ["padel"] };
function context() {
  let profileReads = 0;
  return { userId: "viewer", supabase: {
    rpc: mocks.rpc,
    from: (table: string) => {
      if (table === "profiles") return chain({ data: profileReads++ === 0 ? me : other });
      if (table === "compatibility_scores") return chain({ data: mocks.cached });
      if (table === "blocks") return chain({ data: [], error: null });
      throw new Error(`Unexpected table: ${table}`);
    },
  } };
}
beforeEach(() => {
  mocks.rpc.mockReset().mockResolvedValue({ data: false, error: null });
  mocks.qa = [];
});
describe("answer-independent AI cache", () => {
  it("saves an answer without clearing saved compatibility reads", async () => {
    const invoke = submitQaAnswer as unknown as (input: unknown) => Promise<unknown>;
    await expect(invoke({ context: context(), data: { question: "Your preferred shot?", category: "padel", answer: "Lob" } })).resolves.toEqual({ ok: true });
    expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith("save_my_qa_answer_slot", {
      _question: "Your preferred shot?", _category: "padel", _answer: "Lob", _slot: null,
    });
  });
  it.each([me.id, other.id])("reuses the saved read after %s answers a new question", async (profileId) => {
    mocks.qa = [{ profile_id: profileId, question: "Your preferred shot?", answer: "Lob" }];
    const invoke = getAiCompatibility as unknown as (input: unknown) => Promise<unknown>;
    await expect(invoke({ context: context(), data: { otherProfileId: other.id, lang: "en", refresh: true } })).resolves.toMatchObject({
      score: 76, blurb: "Saved court read", model_version: "v16-en-padel|padel|3x3", stale: false,
    });
    expect(mocks.rpc).not.toHaveBeenCalledWith("save_compat_score", expect.anything());
  });
});