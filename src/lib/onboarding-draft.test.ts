import { describe, expect, it } from "vitest";
import { ONBOARDING_DRAFT_MAX_AGE_MS, draftPhotoFor, parseOnboardingDraft } from "./onboarding-draft";

const now = 1_800_000_000_000;

describe("signup details kept on the device", () => {
  it("gives a returning new player their details back", () => {
    const raw = JSON.stringify({ savedAt: now - 60_000, first_name: "Nayeli", level: "intermediate", locations: ["Spain|Madrid"] });
    expect(parseOnboardingDraft(raw, now)).toMatchObject({ first_name: "Nayeli", level: "intermediate", locations: ["Spain|Madrid"] });
  });

  it("forgets details older than a week", () => {
    const raw = JSON.stringify({ savedAt: now - ONBOARDING_DRAFT_MAX_AGE_MS - 1, first_name: "Nayeli" });
    expect(parseOnboardingDraft(raw, now)).toBeNull();
  });

  it("ignores an empty or unreadable draft", () => {
    expect(parseOnboardingDraft(JSON.stringify({ savedAt: now, first_name: "  " }), now)).toBeNull();
    expect(parseOnboardingDraft("{not json", now)).toBeNull();
    expect(parseOnboardingDraft(null, now)).toBeNull();
  });

  it("returns a photo only to the account that uploaded it", () => {
    const d = { savedAt: now, userId: "a", first_name: "Nayeli", photoUrl: "https://x/p.jpg" };
    expect(draftPhotoFor(d, "a")).toBe("https://x/p.jpg");
    expect(draftPhotoFor(d, "b")).toBeNull();
    expect(draftPhotoFor(d, null)).toBeNull();
  });
});
