import { describe, expect, it } from "vitest";
import { COMMUNITY_LOGO_MAX_BYTES, communityLogoFileError, isCommunityLogoPathForUser } from "./community-logo";

describe("community logo files", () => {
  it("accepts transparent PNG and WebP artwork within the size limit", () => {
    expect(communityLogoFileError({ type: "image/png", size: 200_000 })).toBeNull();
    expect(communityLogoFileError({ type: "image/webp", size: COMMUNITY_LOGO_MAX_BYTES })).toBeNull();
  });

  it("rejects SVG and oversized files", () => {
    expect(communityLogoFileError({ type: "image/svg+xml", size: 1000 })).toBe("type");
    expect(communityLogoFileError({ type: "image/png", size: COMMUNITY_LOGO_MAX_BYTES + 1 })).toBe("size");
  });

  it("allows registration only from the signed-in player's own folder", () => {
    const user = "123e4567-e89b-42d3-a456-426614174000";
    expect(isCommunityLogoPathForUser(`${user}/123e4567-e89b-42d3-a456-426614174001.png`, user)).toBe(true);
    expect(isCommunityLogoPathForUser(`another-user/123e4567-e89b-42d3-a456-426614174001.png`, user)).toBe(false);
    expect(isCommunityLogoPathForUser(`${user}/logo.svg`, user)).toBe(false);
  });
});
