import { describe, expect, it } from "vitest";
import {
  notificationPromptKey,
  shouldShowNotificationPrompt,
} from "./notification-opt-in";

const promptDay = new Date(2026, 10, 29, 13, 0);

describe("one-time sign-in notification prompt", () => {
  it("shows today when permission is undecided and the player has not seen it", () => {
    expect(shouldShowNotificationPrompt({
      supported: true,
      permission: "default",
      seen: false,
      now: promptDay,
    })).toBe(true);
  });

  it("never shows again after the player has seen it", () => {
    expect(shouldShowNotificationPrompt({
      supported: true,
      permission: "default",
      seen: true,
      now: promptDay,
    })).toBe(false);
  });

  it("does not show after today", () => {
    expect(shouldShowNotificationPrompt({
      supported: true,
      permission: "default",
      seen: false,
      now: new Date(2026, 10, 30, 0, 1),
    })).toBe(false);
  });

  it("does not interrupt players who already granted or denied permission", () => {
    for (const permission of ["granted", "denied"] as const) {
      expect(shouldShowNotificationPrompt({
        supported: true,
        permission,
        seen: false,
        now: promptDay,
      })).toBe(false);
    }
  });

  it("does not show where push notifications are unsupported", () => {
    expect(shouldShowNotificationPrompt({
      supported: false,
      permission: "default",
      seen: false,
      now: promptDay,
    })).toBe(false);
  });

  it("remembers the choice separately for each player", () => {
    expect(notificationPromptKey("player-one")).not.toBe(notificationPromptKey("player-two"));
    expect(notificationPromptKey("player-one")).toContain("2026-11-29");
  });
});
