import { describe, expect, it } from "vitest";
import { searchDirectory, type Community, type Directory } from "@/lib/communities";

const place = (country: string, city: string, label: string, area?: string): Community => ({
  key: `${country}|${city}|${area ?? ""}`.toLowerCase(), location: `${country}|${city}|${area ?? ""}`,
  country, city, label, members: 1, mine: false, ...(area ? { area } : {}),
});

const dir: Directory = {
  mine: [], total: 4,
  countries: [
    { country: "Spain", members: 3, cities: [
      { city: "Madrid", members: 2, communities: [place("Spain", "Madrid", "La Moraleja", "La Moraleja"), place("Spain", "Madrid", "Universidad de Alcalá (UAH)", "Universidad de Alcalá (UAH)")] },
      { city: "Málaga", members: 1, communities: [place("Spain", "Málaga", "Teatinos", "Teatinos")] },
    ] },
    { country: "United Kingdom", members: 1, cities: [
      { city: "London", members: 1, communities: [place("United Kingdom", "London", "Chelsea & Battersea", "Chelsea & Battersea")] },
    ] },
  ],
};

const labels = (d: Directory) => d.countries.flatMap((co) => co.cities.flatMap((ci) => ci.communities.map((c) => c.label)));

describe("searchDirectory", () => {
  it("returns every place for empty text", () => {
    expect(searchDirectory(dir, "  ")).toBe(dir);
  });
  it("finds a place by part of its name, ignoring accents and capitals", () => {
    expect(labels(searchDirectory(dir, "alcala"))).toEqual(["Universidad de Alcalá (UAH)"]);
  });
  it("keeps every place in a matching city or country", () => {
    expect(labels(searchDirectory(dir, "malaga"))).toEqual(["Teatinos"]);
    expect(labels(searchDirectory(dir, "spain"))).toHaveLength(3);
  });
  it("returns no places when nothing matches", () => {
    expect(searchDirectory(dir, "tokyo").countries).toEqual([]);
  });
});
