import { describe, expect, it } from "vitest";
import { messageParts } from "../src/lib/message-links";

describe("message links", () => {
  it("preserves the full WhatsApp group invitation and its query", () => {
    const url = "https://chat.whatsapp.com/ExampleGroupInvite?s=cl&p=i&iam=2";
    expect(messageParts(url)).toEqual([{ text: url, href: url }]);
  });
  it("keeps prose and punctuation outside links", () => {
    expect(messageParts("Join (https://wa.me/34620296060).\nSee you!")).toEqual([
      { text: "Join (" }, { text: "https://wa.me/34620296060", href: "https://wa.me/34620296060" }, { text: ").\nSee you!" },
    ]);
  });
  it("supports multiple links and www addresses", () => {
    expect(messageParts("www.example.com https://example.com/game").filter((part) => part.href).map((part) => part.href)).toEqual(["https://www.example.com", "https://example.com/game"]);
  });
  it("never turns unsafe schemes or credential-bearing URLs into links", () => {
    const body = "javascript:alert(1) data:text/html,hi https://user:secret@example.com";
    expect(messageParts(body)).toEqual([{ text: body }]);
  });
  it("preserves ordinary text and balanced URL parentheses", () => {
    expect(messageParts("Hello\nthere")).toEqual([{ text: "Hello\nthere" }]);
    expect(messageParts("https://example.com/game(a)")[0]?.href).toBe("https://example.com/game(a)");
  });
});