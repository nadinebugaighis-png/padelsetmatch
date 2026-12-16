import { describe, expect, it } from "vitest";
import { locationsFromChoices, removeCommunityLocation, selectedCommunityKeys, toggleCommunityLocation } from "./community-selection";

describe("signup community choices", () => {
  it("keeps every club or neighbourhood a new player selected", () => {
    expect(locationsFromChoices([
      "Spain | Madrid | Club El Estudiante",
      "Spain | Madrid | IE University",
      "Spain | Madrid | La Moraleja",
    ])).toEqual([
      "Spain | Madrid | Club El Estudiante",
      "Spain | Madrid | IE University",
      "Spain | Madrid | La Moraleja",
    ]);
  });

  it("still accepts the older single preset link", () => {
    expect(locationsFromChoices("madrid_la_moraleja")).toEqual(["Spain | Madrid | La Moraleja"]);
  });
});

describe("community selection", () => {
  it("selects several communities and deselects only the one tapped", () => {
    const club = "Spain | Madrid | Club El Estudiante";
    const university = "Spain | Madrid | IE University";
    const both = toggleCommunityLocation(toggleCommunityLocation([], club), university);
    expect(both).toEqual([club, university]);
    expect(toggleCommunityLocation(both, club)).toEqual([university]);
  });

  it("recognises an existing Greater La Moraleja alias as the same community", () => {
    const locations = ["Spain | Madrid | El Soto"];
    expect(selectedCommunityKeys(locations).has("spain|madrid|la moraleja")).toBe(true);
    expect(toggleCommunityLocation(locations, "Spain | Madrid | La Moraleja")).toEqual([]);
    expect(removeCommunityLocation(locations, "Spain | Madrid | La Moraleja")).toEqual([]);
  });

  it("does not add beyond the profile location limit", () => {
    const locations = Array.from({ length: 15 }, (_, i) => `Spain | Madrid | Place ${i}`);
    expect(toggleCommunityLocation(locations, "Spain | Madrid | IE University")).toEqual(locations);
  });
});
