import { describe, expect, it } from "vitest";
import { seenBy, seenByEveryone, seenNames, type ChatReader } from "../src/lib/chat-seen";

const sent = "2026-12-15T19:15:00.000Z";
const max: ChatReader = { profile_id: "max", first_name: "Max", last_read_at: "2026-12-15T19:20:00.000Z" };
const rena: ChatReader = { profile_id: "rena", first_name: "Rena", last_read_at: "2026-12-15T19:00:00.000Z" };
const never: ChatReader = { profile_id: "new", first_name: "Ana", last_read_at: null };

describe("chat seen receipts", () => {
  it("marks a message seen once the other player opens the chat after it was sent", () => {
    expect(seenByEveryone(sent, [max])).toBe(true);
  });
  it("keeps a message unseen when the other player last opened the chat before it was sent", () => {
    expect(seenByEveryone(sent, [rena])).toBe(false);
  });
  it("needs every player in a match chat before showing the message as seen by all", () => {
    expect(seenByEveryone(sent, [max, rena])).toBe(false);
    expect(seenByEveryone(sent, [max, { ...rena, last_read_at: "2026-12-15T19:16:00.000Z" }])).toBe(true);
  });
  it("names only the players who have seen it", () => {
    expect(seenNames(sent, [max, rena, never])).toEqual(["Max"]);
    expect(seenBy(sent, [never])).toEqual([]);
  });
  it("never shows seen in a chat with nobody else", () => {
    expect(seenByEveryone(sent, [])).toBe(false);
  });
});
