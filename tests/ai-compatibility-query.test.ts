import { describe, expect, it, vi } from "vitest";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { aiCompatibilityQuery } from "../src/lib/ai-compatibility-query";

describe("on-demand player reads", () => {
  it("makes zero requests on Discover load and reads only the opened player", async () => {
    const client = new QueryClient();
    const read = vi.fn(async (id: string) => ({ id, score: 75 }));
    const options = (playerId: string | undefined) => aiCompatibilityQuery({
      playerId, viewerId: "me", lang: "en", showRead: true,
      hasAnswers: true, needsUnlock: false, read,
    });
    const observer = new QueryObserver(client, options(undefined));
    const unsubscribe = observer.subscribe(() => {});
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(read).toHaveBeenCalledTimes(0);
    observer.setOptions(options("tapped-player"));
    await vi.waitFor(() => expect(observer.getCurrentResult().data).toEqual({ id: "tapped-player", score: 75 }));
    expect(read).toHaveBeenCalledExactlyOnceWith("tapped-player");
    observer.setOptions(options(undefined));
    observer.setOptions(options("tapped-player"));
    await client.invalidateQueries({ queryKey: ["qa-answers"] });
    await client.invalidateQueries({ queryKey: ["discover"] });
    expect(read).toHaveBeenCalledTimes(1);
    unsubscribe();
    client.clear();
  });

  it("does not request a read when SHOW_AI_READ is off, the player is self, or questions are locked", () => {
    const options = { playerId: "other", viewerId: "me", lang: "en", showRead: true, hasAnswers: true, needsUnlock: false, read: vi.fn(async () => ({})) };
    expect(aiCompatibilityQuery({ ...options, showRead: false }).enabled).toBe(false);
    expect(aiCompatibilityQuery({ ...options, playerId: "me" }).enabled).toBe(false);
    expect(aiCompatibilityQuery({ ...options, needsUnlock: true }).enabled).toBe(false);
    expect(aiCompatibilityQuery(options).refetchOnWindowFocus).toBe(false);
    expect(aiCompatibilityQuery(options).refetchOnReconnect).toBe(false);
  });
});