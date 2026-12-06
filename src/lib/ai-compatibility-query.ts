import { queryOptions } from "@tanstack/react-query";

/** Only an open, unlocked player detail may request a read. */
export function aiCompatibilityQuery<T>({
  playerId, viewerId, lang, showRead, hasAnswers, needsUnlock, read,
}: {
  playerId: string | undefined;
  viewerId: string | undefined;
  lang: string;
  showRead: boolean;
  hasAnswers: boolean;
  needsUnlock: boolean;
  read: (playerId: string) => Promise<T>;
}) {
  return queryOptions({
    queryKey: ["ai-compat", playerId, lang],
    queryFn: () => {
      if (!playerId) throw new Error("Open a player first");
      return read(playerId);
    },
    enabled: showRead && !!playerId && playerId !== viewerId && hasAnswers && !needsUnlock,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}