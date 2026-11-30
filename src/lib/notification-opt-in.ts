export const NOTIFICATION_PROMPT_DAY = "2026-11-29";
export const LEGACY_PUSH_ASKED_KEY = "push-asked-after-match-v1";

export function notificationPromptKey(profileId: string) {
  return `push-signin-opt-in-${NOTIFICATION_PROMPT_DAY}:${profileId}`;
}

export function localDayKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shouldShowNotificationPrompt(options: {
  supported: boolean;
  permission: "default" | "granted" | "denied";
  seen: boolean;
  now: Date;
  nativeIos?: boolean;
}) {
  return options.supported
    && options.permission === "default"
    && !options.seen
    && (options.nativeIos === true || localDayKey(options.now) === NOTIFICATION_PROMPT_DAY);
}

export function hasNotificationPromptBeenSeen(storage: Pick<Storage, "getItem">, profileId: string) {
  try {
    return storage.getItem(notificationPromptKey(profileId)) === "1";
  } catch {
    return false;
  }
}

export function markNotificationPromptSeen(storage: Pick<Storage, "setItem">, profileId: string) {
  try {
    storage.setItem(notificationPromptKey(profileId), "1");
    // The older after-match prompt shares this device's one-time decision.
    storage.setItem(LEGACY_PUSH_ASKED_KEY, "1");
  } catch {
    // The open prompt still appears once when storage is unavailable.
  }
}
