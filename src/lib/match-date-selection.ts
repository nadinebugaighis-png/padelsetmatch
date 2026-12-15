// The Matches feed opens on today + tomorrow only, so a week of ready-made games
// never turns into one endless list. "All dates" stays an optional choice.
export const DEFAULT_MATCH_DAY_COUNT = 2;

export function defaultMatchDays(allKeys: string[]) {
  return new Set(allKeys.slice(0, DEFAULT_MATCH_DAY_COUNT));
}

// "All dates" is one choice, rather than 45 visibly selected choices.
export function toggleMatchDay(selected: Set<string>, key: string, allKeys: string[]) {
  if (selected.size === allKeys.length) return new Set([key]);
  const next = new Set(selected);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  if (next.size === 0) next.add(key);
  return next;
}

// Split an already time-sorted list into consecutive calendar-day groups.
export function groupByDay<T>(items: T[], keyOf: (item: T) => string) {
  const groups: Array<{ key: string; items: T[] }> = [];
  for (const item of items) {
    const key = keyOf(item);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(item);
    else groups.push({ key, items: [item] });
  }
  return groups;
}

// The chosen days survive leaving and returning to the Matches page within one
// app session. "all" is stored as a marker so new days still count as included.
export const MATCH_DAYS_STORAGE_KEY = "psm.matchDays";

export function serializeMatchDays(selected: Set<string>, allKeys: string[]) {
  return selected.size === allKeys.length ? "all" : JSON.stringify([...selected]);
}

export function restoreMatchDays(saved: string | null, allKeys: string[]): Set<string> | null {
  if (!saved) return null;
  if (saved === "all") return new Set(allKeys);
  try {
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return null;
    const valid = new Set(allKeys);
    const kept = parsed.filter((k): k is string => typeof k === "string" && valid.has(k));
    return kept.length ? new Set(kept) : null;
  } catch {
    return null;
  }
}

// Games on later days than the ones on screen, so a match made for next week is
// seen (and joined) in advance and the page never looks empty. Nothing is added
// when every date is already showing.
export function comingUpAfter<T>(items: T[], selected: Set<string>, allKeys: string[], keyOf: (item: T) => string, limit = 8): T[] {
  if (selected.size >= allKeys.length) return [];
  const order = new Map(allKeys.map((key, index) => [key, index]));
  let last = -1;
  for (const key of selected) last = Math.max(last, order.get(key) ?? -1);
  return items.filter((item) => (order.get(keyOf(item)) ?? -1) > last).slice(0, limit);
}
