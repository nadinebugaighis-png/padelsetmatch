import { describe, expect, it } from "vitest";
import {
  hasNotificationPromptBeenSeen,
  markNotificationPromptSeen,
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

  it("keeps the web campaign limited to 29 November 2026", () => {
    expect(shouldShowNotificationPrompt({
      supported: true,
      permission: "default",
      seen: false,
      now: new Date(2026, 10, 30, 0, 1),
    })).toBe(false);
  });

  it("offers new iPhone players notifications on 30 November and later", () => {
    for (const now of [new Date(2026, 10, 30), new Date(2027, 0, 15)]) {
      expect(shouldShowNotificationPrompt({
        supported: true,
        permission: "default",
        seen: false,
        now,
        nativeIos: true,
      })).toBe(true);
    }
  });

  it("does not repeat yesterday's ask or a later iPhone dismissal", () => {
    const items = new Map<string, string>();
    const storage = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => { items.set(key, value); },
    };
    // Retain the campaign key so existing players are not asked twice.
    storage.setItem("push-signin-opt-in-2026-11-29:existing-player", "1");
    markNotificationPromptSeen(storage, "new-player");
    for (const profileId of ["existing-player", "new-player"]) {
      expect(shouldShowNotificationPrompt({
        supported: true,
        permission: "default",
        seen: hasNotificationPromptBeenSeen(storage, profileId),
        now: new Date(2026, 10, 30),
        nativeIos: true,
      })).toBe(false);
    }
    expect(hasNotificationPromptBeenSeen(storage, "another-player")).toBe(false);
  });

  it("never asks iPhone players with granted or denied permission", () => {
    for (const permission of ["granted", "denied"] as const) {
      expect(shouldShowNotificationPrompt({
        supported: true,
        permission,
        seen: false,
        now: new Date(2026, 10, 30),
        nativeIos: true,
      })).toBe(false);
    }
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
