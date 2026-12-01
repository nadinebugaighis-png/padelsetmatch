import { supabase } from "@/integrations/supabase/client";

/** One-time notices: remembered on this device and on the signed-in account, so they don't return on a new device or after storage resets. */
export async function hasSeen(key: string): Promise<boolean> {
  try { if (localStorage.getItem(key)) return true; } catch { /* storage blocked */ }
  try {
    const { data } = await supabase.auth.getSession();
    const seen = (data.session?.user.user_metadata as Record<string, unknown> | undefined)?.["seen_once"];
    if (Array.isArray(seen) && seen.includes(key)) {
      try { localStorage.setItem(key, "1"); } catch { /* ignore */ }
      return true;
    }
  } catch { /* offline */ }
  return false;
}

export async function markSeen(key: string): Promise<void> {
  try { localStorage.setItem(key, "1"); } catch { /* ignore */ }
  try {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return;
    const prev = (user.user_metadata as Record<string, unknown>)["seen_once"];
    const list = Array.isArray(prev) ? (prev as string[]) : [];
    if (list.includes(key)) return;
    await supabase.auth.updateUser({ data: { seen_once: [...list, key] } });
  } catch { /* ignore */ }
}
