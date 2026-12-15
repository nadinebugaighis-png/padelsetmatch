// One on-brand confirmation sheet for the whole app, instead of the phone's
// plain system pop-up. askConfirm resolves true when the player confirms.
export type ConfirmRequest = {
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  resolve: (ok: boolean) => void;
};

type Listener = (request: ConfirmRequest) => void;
let listener: Listener | null = null;

export function setConfirmListener(next: Listener | null) {
  listener = next;
}

export function askConfirm(message: string, labels?: { confirm?: string; cancel?: string }): Promise<boolean> {
  return new Promise((resolve) => {
    if (!listener) {
      resolve(typeof window !== "undefined" ? window.confirm(message) : false);
      return;
    }
    listener({
      message,
      resolve,
      ...(labels?.confirm ? { confirmLabel: labels.confirm } : {}),
      ...(labels?.cancel ? { cancelLabel: labels.cancel } : {}),
    });
  });
}

/** "Leave this match? You can rejoin later." -> title + detail. */
export function splitConfirmMessage(message: string): { title: string; detail: string | null } {
  const text = message.trim();
  const match = /^(.{3,90}?[?!.])\s+(.+)$/s.exec(text);
  if (!match) return { title: text, detail: null };
  return { title: match[1] ?? text, detail: match[2] ?? null };
}
