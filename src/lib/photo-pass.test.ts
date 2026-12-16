import { describe, expect, it } from "vitest";
import { issuePhotoPass, readPhotoPass } from "./photo-pass.server";

const user = "11111111-2222-3333-4444-555555555555";
const secret = "test-secret";
const WEEK = 7 * 24 * 60 * 60 * 1000;
const now = 3000 * WEEK + 1234;

describe("photo viewing pass", () => {
  it("identifies the signed-in player it was issued to", async () => {
    const { pass } = await issuePhotoPass(user, secret, now);
    expect(await readPhotoPass(pass, secret, now)).toBe(user);
    expect(await readPhotoPass(pass, secret, now + WEEK)).toBe(user);
  });
  it("refuses a missing, forged or borrowed pass", async () => {
    const { pass } = await issuePhotoPass(user, secret, now);
    expect(await readPhotoPass(null, secret, now)).toBeNull();
    expect(await readPhotoPass(pass.replace(user, "99999999-2222-3333-4444-555555555555"), secret, now)).toBeNull();
    expect(await readPhotoPass(pass, "other-secret", now)).toBeNull();
    expect(await readPhotoPass(pass.slice(0, -1) + (pass.endsWith("0") ? "1" : "0"), secret, now)).toBeNull();
  });
  it("expires after the following week", async () => {
    const { pass } = await issuePhotoPass(user, secret, now);
    expect(await readPhotoPass(pass, secret, now + 2 * WEEK)).toBeNull();
  });
});
