import { describe, expect, it } from "vitest";
import { buildDirectory, communityOf, isCityOnly, isVisitingOther, newCommunityLocation } from "./communities";

const p = (...locations: string[]) => ({ locations });
const find = (d: ReturnType<typeof buildDirectory>, label: string) =>
  d.countries.flatMap((c) => c.cities.flatMap((ci) => ci.communities)).find((c) => c.label === label);

describe("community directory", () => {
  const members = [
    p("Spain | Madrid | La Moraleja", "Spain | Madrid | El Encinar de los Reyes"),
    p("Spain | Madrid | El Soto de La Moraleja"),
    p("Spain | Madrid | Alcobendas"),
    p("Spain | Madrid | "),
    p("United Arab Emirates | Dubai | "),
    p("United Arab Emirates | Dubai | Arabian Ranches"),
  ];
  const d = buildDirectory(members, ["Spain | Madrid | La Moraleja"]);

  it("counts a Greater La Moraleja member once", () => {
    expect(find(d, "La Moraleja")?.members).toBe(2);
  });
  it("Dubai is one city-wide community counting every Dubai player", () => {
    expect(find(d, "Dubai")?.members).toBe(2);
    expect(find(d, "Arabian Ranches")).toBeUndefined();
  });
  it("hides a whole-Madrid entry because Madrid has neighbourhood communities", () => {
    expect(find(d, "Madrid")).toBeUndefined();
  });
  it("marks my communities", () => {
    expect(d.mine.map((c) => c.label)).toEqual(["La Moraleja"]);
    expect(find(d, "La Moraleja")?.mine).toBe(true);
    expect(find(d, "Alcobendas")?.mine).toBe(false);
  });
  it("always lists the curated communities, even with no members yet", () => {
    expect(find(d, "Coconut Grove & Brickell")?.members).toBe(0);
  });
  it("orders countries by members", () => {
    expect(d.countries[0]?.country).toBe("Spain");
  });
  it("attaches an uploaded logo to its canonical community", () => {
    const key = communityOf("Spain | Madrid | El Soto")!.key;
    const withLogo = buildDirectory(members, [], { [key]: "https://signed.example/logo.png" });
    expect(find(withLogo, "La Moraleja")?.logo).toBe("https://signed.example/logo.png");
  });
  it("keeps official artwork ahead of an uploaded image for the same community", () => {
    const key = communityOf("Spain | Madrid | Club El Estudiante")!.key;
    const withLogo = buildDirectory([], [], { [key]: "https://signed.example/unofficial.png" });
    expect(find(withLogo, "Club El Estudiante")?.logo).toMatch(/club-el-estudiante-logo\.png$/);
  });
});

describe("starting a community", () => {
  it("saves country, city and neighbourhood", () => {
    expect(newCommunityLocation(" Italy ", "Milan", "Brera")).toBe("Italy | Milan | Brera");
  });
  it("allows a whole city", () => {
    expect(newCommunityLocation("Italy", "Milan", "")).toBe("Italy | Milan | ");
  });
  it("requires a country and a city", () => {
    expect(newCommunityLocation("", "Milan", "Brera")).toBeNull();
    expect(newCommunityLocation("Italy", " ", "")).toBeNull();
  });
  it("folds a neighbourhood into its existing community", () => {
    expect(communityOf("Spain | Madrid | El Soto")?.key).toBe(communityOf("Spain | Madrid | La Moraleja")?.key);
  });
});

describe("Padelodontics", () => {
  it("is listed under London with its seal, even before anyone joins", () => {
    const d = buildDirectory([], []);
    const london = d.countries.find((c) => c.country === "United Kingdom")?.cities.find((c) => c.city === "London");
    const p = london?.communities.find((c) => c.label === "Padelodontics");
    expect(p?.logo).toMatch(/padelodontics_seal\.png$/);
    expect(p?.members).toBe(0);
  });

  it("counts a member who keeps another London community too", () => {
    const tarik = { locations: ["United Kingdom | London | Chelsea & Battersea", "United Kingdom | London | Padelodontics"] };
    const d = buildDirectory([tarik], tarik.locations);
    const p = d.mine.find((c) => c.label === "Padelodontics");
    expect(p?.members).toBe(1);
    expect(d.mine.map((c) => c.label)).toEqual(["Chelsea & Battersea", "Padelodontics"]);
  });
});

describe("city-only communities", () => {
  it("treats a city whose players chose no neighbourhood as one entry", () => {
    const d = buildDirectory([p("United States | Seattle | "), p("United States | Palm Beach | Delray Beach")], []);
    const us = d.countries.find((c) => c.country === "United States")!;
    const seattle = us.cities.find((c) => c.city === "Seattle")!;
    const palm = us.cities.find((c) => c.city === "Palm Beach")!;
    expect(isCityOnly(seattle)).toBe(true);
    expect(isCityOnly(palm)).toBe(false);
  });

  it("folds Dubai neighbourhoods into one Dubai community", () => {
    const d = buildDirectory([p("United Arab Emirates | Dubai | "), p("United Arab Emirates | Dubai | Arabian Ranches")], []);
    const dubai = d.countries.find((c) => c.country === "United Arab Emirates")!.cities[0]!;
    expect(isCityOnly(dubai)).toBe(true);
    expect(dubai.communities[0]!.members).toBe(2);
  });
});

describe("visiting another community", () => {
  it("counts a visit to Benghazi from Madrid as visiting", () => {
    expect(isVisitingOther("Libya | Benghazi | ", ["Spain | Madrid | La Moraleja"])).toBe(true);
  });
  it("is not visiting when the community is one of mine", () => {
    expect(isVisitingOther("Spain | Madrid | La Moraleja", ["Spain | Madrid | La Moraleja"])).toBe(false);
  });
  it("is not visiting with no community chosen", () => {
    expect(isVisitingOther(null, ["Spain | Madrid | La Moraleja"])).toBe(false);
  });
});

import { publicDirectory } from "./communities";
describe("publicDirectory", () => {
  const c = (country: string, city: string, label: string, members: number, mine = false, logo?: string) =>
    ({ key: `${country}|${city}|${label}`.toLowerCase(), location: "", country, city, area: label, label, members, mine, ...(logo ? { logo } : {}) });
  const dir = {
    mine: [c("Spain", "Madrid", "La Moraleja", 58, true)],
    total: 0,
    countries: [
      { country: "Spain", members: 0, cities: [{ city: "Madrid", members: 0, communities: [c("Spain", "Madrid", "La Moraleja", 58, true), c("Spain", "Madrid", "Lonely", 1)] }] },
      { country: "Libya", members: 0, cities: [{ city: "Benghazi", members: 0, communities: [c("Libya", "Benghazi", "Benghazi", 1)] }] },
      { country: "United Kingdom", members: 0, cities: [{ city: "London", members: 0, communities: [c("United Kingdom", "London", "Chelsea", 7), c("United Kingdom", "London", "Padelodontics", 0, false, "logo.png")] }] },
    ],
  };
  it("shows one-member communities to others", () => {
    const r = publicDirectory(dir);
    const labels = r.countries.flatMap((co) => co.cities.flatMap((ci) => ci.communities.map((x) => x.label)));
    expect(labels).toContain("Lonely");
    expect(labels).toContain("Benghazi");
  });
  it("shows Berlin neighbourhoods when their only member is another player", () => {
    const berlin = buildDirectory([p(
      "Germany | Berlin | Charlottenburg",
      "Germany | Berlin | Mitte",
      "Germany | Berlin | Steglitz",
    )], ["Spain | Madrid | La Moraleja"]);
    const germany = publicDirectory(berlin).countries.find((co) => co.country === "Germany");
    expect(germany?.cities.find((ci) => ci.city === "Berlin")?.communities.map((community) => ({ label: community.label, members: community.members }))).toEqual([
      { label: "Charlottenburg", members: 1 },
      { label: "Mitte", members: 1 },
      { label: "Steglitz", members: 1 },
    ]);
  });
  it("keeps a one-member community visible to its founder", () => {
    const own = { ...dir, countries: [{ country: "Libya", members: 0, cities: [{ city: "Benghazi", members: 0, communities: [c("Libya", "Benghazi", "Benghazi", 1, true)] }] }] };
    expect(publicDirectory(own).countries).toHaveLength(1);
  });
  it("keeps branded communities even before members join", () => {
    const labels = publicDirectory(dir).countries.flatMap((co) => co.cities.flatMap((ci) => ci.communities.map((x) => x.label)));
    expect(labels).toContain("Padelodontics");
  });
  it("does not publish an empty community just because an upload exists", () => {
    const empty = { ...dir, countries: [{ country: "Italy", members: 0, cities: [{ city: "Milan", members: 0, communities: [c("Italy", "Milan", "Brera", 0, false, "signed-logo.png")] }] }] };
    expect(publicDirectory(empty).countries).toEqual([]);
  });
  it("lists the whole world with my country first", () => {
    const flipped = { ...dir, countries: [...dir.countries].reverse() };
    expect(publicDirectory(flipped).countries.map((co) => co.country)).toEqual(["Spain", "United Kingdom", "Libya"]);
  });
});

describe("Club de Pádel La Moraleja", () => {
  it("is its own community, separate from the La Moraleja neighbourhood", async () => {
    const { communityOf } = await import("./communities");
    expect(communityOf("Spain | Madrid | Club de Pádel La Moraleja")?.label).toBe("Club de Pádel La Moraleja");
    expect(communityOf("Spain | Madrid | Club de Pádel La Moraleja")?.key).not.toBe(communityOf("Spain | Madrid | La Moraleja")?.key);
  });
});

describe("Madrid clubs and university", () => {
  it("lists each official community once under Madrid with its supplied artwork", () => {
    const d = buildDirectory([], []);
    const madrid = d.countries.find((c) => c.country === "Spain")?.cities.find((c) => c.city === "Madrid");
    const expected = new Map([
      ["Club de Pádel La Moraleja", "la-moraleja-club-logo.jpeg"],
      ["Club El Estudiante", "club-el-estudiante-logo.png"],
      ["Club de Tenis La Moraleja", "club-de-tenis-la-moraleja-logo.png"],
      ["IE University", "ie-university-logo.webp"],
      ["Universidad de Alcalá (UAH)", "universidad-de-alcala-logo.png"],
      ["Universidad Europea de Madrid", "universidad-europea-logo.png"],
      ["Universidad Rey Juan Carlos (URJC)", "urjc-logo.png"],
    ]);
    for (const [label, artwork] of expected) {
      const matches = madrid?.communities.filter((c) => c.label === label) ?? [];
      expect(matches).toHaveLength(1);
      expect(matches[0]?.logo).toMatch(new RegExp(`${artwork.replace(".", "\\.")}$`));
    }
  });
});
