import { describe, expect, it } from "vitest";
import { Route as playersEn } from "../routes/find-padel-partners-madrid";
import { Route as appsEn } from "../routes/padel-apps-madrid";
import { Route as playersEs } from "../routes/buscar-jugadores-padel-madrid";
import { Route as appsEs } from "../routes/apps-padel-madrid";
import { Route as nearbyEs } from "../routes/padel-cerca-de-mi";

describe("old guide links retain permanent, localized destinations", () => {
  for (const [name, route, destination] of [
    ["English player guide", playersEn, "/about"],
    ["English apps guide", appsEn, "/about"],
    ["Spanish player guide", playersEs, "/sobre-padelsetmatch"],
    ["Spanish apps guide", appsEs, "/sobre-padelsetmatch"],
    ["Spanish nearby guide", nearbyEs, "/sobre-padelsetmatch"],
  ] as const) {
    it(name, () => {
      let result: unknown;
      try {
        route.options.beforeLoad?.({} as never);
      } catch (redirect) {
        result = redirect;
      }
      expect(result).toMatchObject({ options: { to: destination, statusCode: 301 } });
    });
  }
});
