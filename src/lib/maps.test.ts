import { describe, expect, it } from "vitest";
import { mapLinks, mapTarget } from "./maps";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126 Mobile";
const DESKTOP = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 Chrome/126";

describe("mapLinks", () => {
  it("encodes the place and keeps the Google place id on the website link", () => {
    const l = mapLinks({ query: "Club de Pádel La Moraleja Madrid", placeId: "ChIJ123" });
    expect(l.web).toBe(
      "https://www.google.com/maps/search/?api=1&query=Club%20de%20P%C3%A1del%20La%20Moraleja%20Madrid&query_place_id=ChIJ123",
    );
    expect(l.googleApp).toBe("comgooglemaps://?q=Club%20de%20P%C3%A1del%20La%20Moraleja%20Madrid");
    expect(l.appleApp).toBe("maps://?q=Club%20de%20P%C3%A1del%20La%20Moraleja%20Madrid");
  });
});

describe("mapTarget", () => {
  it("opens the maps app straight from the iPhone app", () => {
    expect(mapTarget({ native: true, userAgent: IPHONE })).toBe("google-app");
  });
  it("uses Apple Maps from an iPhone browser, never Google's web page", () => {
    expect(mapTarget({ native: false, userAgent: IPHONE })).toBe("apple-web");
  });
  it("opens the maps app from the Android app", () => {
    expect(mapTarget({ native: true, userAgent: ANDROID })).toBe("android-app");
  });
  it("keeps the website link on computers and Android browsers", () => {
    expect(mapTarget({ native: false, userAgent: DESKTOP })).toBe("web");
    expect(mapTarget({ native: false, userAgent: ANDROID })).toBe("web");
  });
});
