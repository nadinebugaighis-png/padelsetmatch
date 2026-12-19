import { describe, expect, it } from "vitest";
import { isNoiseError } from "./telemetry";

describe("isNoiseError", () => {
  it("ignores the rejection thrown by link-scanning bots", () => {
    expect(
      isNoiseError(new Error("Object Not Found Matching Id:3, MethodName:update, ParamCount:4")),
    ).toBe(true);
  });

  it("still reports a real app error", () => {
    expect(isNoiseError(new Error("Cannot read properties of undefined (reading 'id')"))).toBe(false);
  });
});
