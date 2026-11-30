import { describe, expect, it } from "vitest";
import { clubBookingLink, tagBookingUrl } from "./club-booking";

const UTM = "utm_source=padelsetmatch&utm_medium=app&utm_campaign=book_court";
const MORALEJA = `https://playtomic.com/tenant/e0448759-a18b-4b53-a3d5-b8cb7333c7d7?${UTM}`;

describe("clubBookingLink", () => {
  it("sends Club de Pádel La Moraleja to its Playtomic page", () => {
    expect(clubBookingLink({ club_name: "Club de Pádel La Moraleja", club_place_id: "abc" })).toEqual({ url: MORALEJA, source: "club", club: "club_padel_la_moraleja" });
    expect(clubBookingLink({ club_name: "La Moraleja Club de Pádel", club_place_id: "abc" })?.url).toBe(MORALEJA);
  });

  it("sends Club Irlandesas to its Playtomic app link", () => {
    expect(clubBookingLink({ club_name: "Club Irlandesas", club_place_id: "abc" })?.url)
      .toBe(`https://playtomic.com/tenant/c4204b18-1228-466a-89f8-a94f181f37c3?${UTM}`);
  });

  it("sends Cálido Alcobendas to its Playtomic app link", () => {
    expect(clubBookingLink({ club_name: "Cálido Alcobendas", club_place_id: "abc" })?.url)
      .toBe(`https://playtomic.com/tenant/4fb9cb56-8fe7-46f9-9b57-c83cf1da18f8?${UTM}`);
  });

  it("sends Riber Pádel Moraleja to its own link, not La Moraleja's", () => {
    expect(clubBookingLink({ club_name: "Riber Pádel Moraleja Club", club_place_id: "abc" })?.url)
      .toBe(`https://playtomic.com/tenant/a788ca6f-847a-4745-8d31-cab2e332c17b?${UTM}`);
  });

  it("sends Liceo Europeo to its Playtomic app link", () => {
    expect(clubBookingLink({ club_name: "Liceo Europeo - Pádel y Fútbol", club_place_id: "abc" })?.url)
      .toBe(`https://playtomic.com/tenant/da765f8e-43b3-11e8-8674-52540049669c?${UTM}`);
  });

  it("sends Golf Park to its Playtomic app link", () => {
    expect(clubBookingLink({ club_name: "Golf Park", club_place_id: "abc" })?.url)
      .toBe(`https://playtomic.com/tenant/da7887db-43b3-11e8-8674-52540049669c?${UTM}`);
  });

  it("sends Las Tablas Sports Club to its Playtomic app link", () => {
    expect(clubBookingLink({ club_name: "Las Tablas Sports Club", club_place_id: "abc" })?.url)
      .toBe(`https://playtomic.com/tenant/da79175c-43b3-11e8-8674-52540049669c?${UTM}`);
  });

  it("sends FMP Canal de Isabel II (Chamberí) to its Playtomic page", () => {
    expect(clubBookingLink({ club_name: "FMP Canal De Isabel II", club_place_id: "abc" })).toEqual({
      url: `https://playtomic.com/clubs/fmp-canal-de-isabel-ii?${UTM}`, source: "club", club: "fmp_canal_isabel_ii",
    });
  });

  it("sends Parque de Santander (Chamberí, not on Playtomic) to its own booking site", () => {
    expect(clubBookingLink({ club_name: "Parque Deportivo Santander", club_place_id: "abc" })?.url)
      .toBe(`https://www.ocioydeportecanal.es/es/signin?${UTM}`);
    expect(clubBookingLink({ club_name: "Canal Ocio y Deporte", club_place_id: "abc" })?.club).toBe("parque_santander");
  });

  it("FMP Puerta de Hierro is not mistaken for FMP Canal", () => {
    expect(clubBookingLink({ club_name: "FMP Parque Deportivo Puerta De Hierro", club_place_id: "abc" })?.club).toBe("other");
  });

  it("prefers the host's own Playtomic link", () => {
    expect(
      clubBookingLink({ club_name: "Club de Pádel La Moraleja", playtomic_link: "playtomic.com/clubs/my-club" }),
    ).toEqual({ url: `https://playtomic.com/clubs/my-club?${UTM}`, source: "host", club: "club_padel_la_moraleja" });
  });

  it("never offers booking for undecided clubs", () => {
    expect(clubBookingLink({ club_name: "La Moraleja · Club por decidir", club_place_id: "x" })).toBeNull();
    expect(clubBookingLink({ club_name: "TBD", club_place_id: "x" })).toBeNull();
  });

  it("never offers booking for private or free courts", () => {
    expect(clubBookingLink({ club_name: "Club de Pádel La Moraleja", is_private_court: true })).toBeNull();
    expect(clubBookingLink({ club_name: "Club de Pádel La Moraleja", free_court: true })).toBeNull();
  });

  it("typed home addresses get no booking link", () => {
    expect(clubBookingLink({ club_name: "Paseo de Los Parques 6", club_place_id: null })).toBeNull();
  });

  it("other picked clubs fall back to a Playtomic search", () => {
    const r = clubBookingLink({ club_name: "Ola Club", city: "Doral", club_place_id: "p1" });
    expect(r?.source).toBe("search");
    expect(r?.url).toBe("https://www.google.com/search?q=Playtomic%20Ola%20Club%20Doral");
  });

  it("tags Playtomic links as coming from PadelSetMatch, replacing Playtomic's share tags", () => {
    expect(tagBookingUrl("https://playtomic.com/tenant/abc?utm_source=app_ios&utm_campaign=share"))
      .toBe(`https://playtomic.com/tenant/abc?${UTM}`);
  });

  it("leaves the Google search fallback untagged", () => {
    expect(clubBookingLink({ club_name: "Ola Club", city: "Doral", club_place_id: "p1" })?.url).not.toContain("utm_");
  });

  it("reports unlisted clubs as 'other'", () => {
    expect(clubBookingLink({ club_name: "Ola Club", city: "Doral", club_place_id: "p1" })?.club).toBe("other");
  });
  it("links Lammas Park (London) to its ParkSports booking page", () => {
    const r = clubBookingLink({ club_name: "Lammas Park Tennis & Padel", club_place_id: "abc" });
    expect(r?.club).toBe("parksports_lammas");
    expect(r?.url).toContain("lammas.parksports.co.uk/Booking/BookByDate");
    expect(r?.url).toContain("resource-group-id=2f693518-ea79-40ef-8f53-13cb83bf211f");
  });
  it("links London Playtomic clubs", () => {
    expect(clubBookingLink({ club_name: "Rocks Lane Chiswick", club_place_id: "abc" })?.url).toContain("playtomic.com/clubs/rocks-lane-chiswick");
    expect(clubBookingLink({ club_name: "Padel Social Club - Earl's Court", club_place_id: "abc" })?.club).toBe("padel_social_earls_court");
    expect(clubBookingLink({ club_name: "Padel Social Club The O2", club_place_id: "abc" })?.club).toBe("padel_social_o2");
  });
  it("links London Padel Mates clubs", () => {
    expect(clubBookingLink({ club_name: "Padium Canary Wharf", club_place_id: "abc" })?.url).toContain("padelmates.se/club/47d2eb0db7194a9dbd29783c3a2a82ad");
    expect(clubBookingLink({ club_name: "Racketeer", club_place_id: "abc" })?.url).toContain("padelmates.se/club/");
    expect(clubBookingLink({ club_name: "Rocket Padel Battersea Power Station", club_place_id: "abc" })?.club).toBe("rocket_padel_battersea");
  });
});

describe("Book a court in every community", async () => {
  const { bookCourtClubs, bookCourtRegionFor, BOOK_COURT_REGIONS } = await import("./club-booking");
  it("every city tab has clubs", () => {
    const clubs = bookCourtClubs();
    for (const r of BOOK_COURT_REGIONS) expect(clubs.filter((c) => c.region === r).length).toBeGreaterThan(0);
    expect(clubs.filter((c) => c.region === "dc")).toHaveLength(5);
  });
  it("opens on the player's own city", () => {
    expect(bookCourtRegionFor(["United Arab Emirates | Dubai | "])).toBe("dubai");
    expect(bookCourtRegionFor(["United States | Miami | Coconut Grove & Brickell"])).toBe("miami");
    expect(bookCourtRegionFor(["United States | Washington DC | Georgetown"])).toBe("dc");
    expect(bookCourtRegionFor(["United States | Northern Virginia | Arlington"])).toBe("dc");
    expect(bookCourtRegionFor(["Spain | Marbella | "])).toBe("marbella");
    expect(bookCourtRegionFor(["United Kingdom | London | Chelsea & Battersea"])).toBe("london");
    expect(bookCourtRegionFor(["Spain | Madrid | La Moraleja"])).toBe("madrid");
  });
  it("links DC area clubs to their verified booking pages", () => {
    expect(clubBookingLink({ club_name: "Padel Up", club_place_id: "x" })?.url).toContain("playtomic.com/clubs/padelupusa");
    expect(clubBookingLink({ club_name: "Padel District USA", club_place_id: "x" })?.url).toContain("padeldistrictusa.com");
    expect(clubBookingLink({ club_name: "Padel Social Bethesda", club_place_id: "x" })?.url).toContain("playtomic.com/clubs/padel-social-bethesda");
    expect(clubBookingLink({ club_name: "Glassbox Padel Club", club_place_id: "x" })?.url).toContain("playtomic.com/clubs/padel-garten-by-glassbox-padel-club");
    expect(clubBookingLink({ club_name: "BMorePadel", club_place_id: "x" })?.url).toContain("playtomic.com/clubs/bmorepadel");
  });
  it("Ultra Aventura and Magic City get their own pages", () => {
    expect(clubBookingLink({ club_name: "Ultra Padel Aventura", club_place_id: "x" })?.club).toBe("ultra_padel_aventura");
    expect(clubBookingLink({ club_name: "Ultra Padel Miami - Magic City", club_place_id: "x" })?.club).toBe("ultra_padel_magic_city");
    expect(clubBookingLink({ club_name: "Los Naranjos Padel Club", club_place_id: "x" })?.club).toBe("los_naranjos_marbella");
  });
});
