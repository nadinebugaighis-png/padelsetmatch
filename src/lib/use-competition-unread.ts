import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { hasUnseenCompetitions, mergeSeenCompetitions, readSeenCompetitions, type CompetitionNotice } from "./competition-unread";

const CHANGE_EVENT = "psm-competitions-viewed";

/** Only competitions readable by this account can produce a dot. */
export function useCompetitionUnread() {
  const [userId, setUserId] = useState<string | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  const storageKey = userId ? `psm-competitions-seen:${userId}` : null;
  useEffect(() => {
    setReady(false);
    if (!storageKey) { setSeen([]); return; }
    const read = () => {
      try { setSeen(readSeenCompetitions(localStorage.getItem(storageKey))); } catch { setSeen([]); }
      setReady(true);
    };
    read();
    window.addEventListener("storage", read);
    window.addEventListener(CHANGE_EVENT, read);
    return () => {
      window.removeEventListener("storage", read);
      window.removeEventListener(CHANGE_EVENT, read);
    };
  }, [storageKey]);

  const { data = [] } = useQuery({
    queryKey: ["competition-notices", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data: rows, error } = await supabase.from("competitions")
        .select("id,starts_at,ends_at").order("starts_at", { ascending: true }).limit(100);
      if (error) throw error;
      return rows ?? [];
    },
    staleTime: 0,
    refetchInterval: 60_000,
  });

  const markViewed = useCallback((rows: CompetitionNotice[]) => {
    if (!storageKey || !ready) return;
    let previous = seen;
    try { previous = readSeenCompetitions(localStorage.getItem(storageKey)); } catch { /* use memory */ }
    const next = mergeSeenCompetitions(previous, rows);
    if (next.length === seen.length && next.every((id, i) => id === seen[i])) return;
    setSeen(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch { /* retain the viewed state in memory */ }
  }, [storageKey, ready, seen]);

  return { unread: ready && hasUnseenCompetitions(data, seen), markViewed };
}