import { communityOf } from "./communities";
import { presetByKey } from "./location-presets";
import { decodeLocation, encodeLocation } from "./types";

/** Convert one or more signup choices into saved profile locations. */
export function locationsFromChoices(choice: string | string[] | undefined): string[] {
  const choices = Array.isArray(choice) ? choice : choice ? [choice] : [];
  const locations = choices.flatMap((item) => {
    const preset = item.includes("|") ? decodeLocation(item) : presetByKey(item);
    if (!preset?.country || !preset.city) return [];
    return [encodeLocation({ country: preset.country, city: preset.city, ...(preset.area ? { area: preset.area } : {}) })];
  });
  return [...new Set(locations)];
}

export function selectedCommunityKeys(locations: string[]): Set<string> {
  return new Set(locations.map((location) => communityOf(location)?.key).filter((key): key is string => !!key));
}

/** Add or remove a community without creating a duplicate through an area alias. */
export function toggleCommunityLocation(locations: string[], target: string, maximum = 15): string[] {
  const key = communityOf(target)?.key;
  const selected = key ? selectedCommunityKeys(locations).has(key) : locations.includes(target);
  if (selected) return locations.filter((location) => key ? communityOf(location)?.key !== key : location !== target);
  if (locations.length >= maximum) return locations;
  return [...locations, target];
}

export function removeCommunityLocation(locations: string[], target: string): string[] {
  const key = communityOf(target)?.key;
  return locations.filter((location) => key ? communityOf(location)?.key !== key : location !== target);
}
