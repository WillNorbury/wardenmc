import { describe, expect, it } from "vitest";
import { parseTwitchWatch, twitchWatchPath, twitchEmbedUrl } from "@/lib/twitch-watch";
import { watchCommentBody } from "@/components/site/TwitchWatchComments";

describe("website Twitch watching", () => {
  it("opens profile live streams on the website", () => {
    expect(twitchWatchPath("Will_Norbury")).toBe("/watch?v=live%3Awill_norbury");
    expect(parseTwitchWatch(new URLSearchParams("v=live%3Awill_norbury"))).toEqual({ channel: "will_norbury", videoId: "live" });
  });
  it("keeps broadcasts distinct and rejects invalid links", () => {
    expect(twitchWatchPath("will_norbury", "1234")).toBe("/watch?v=1234&channel=will_norbury");
    expect(parseTwitchWatch(new URLSearchParams("v=1234&channel=will_norbury"))).toEqual({ channel: "will_norbury", videoId: "1234" });
    expect(parseTwitchWatch(new URLSearchParams("v=LfH-kqckFj4"))).toBeNull();
    expect(parseTwitchWatch(new URLSearchParams("v=live:bad/login"))).toBeNull();
  });
  it("embeds Twitch on the current website host", () => {
    const live = new URL(twitchEmbedUrl("will_norbury", "live", "wardenhq.xyz"));
    expect(live.searchParams.get("channel")).toBe("will_norbury");
    expect(live.searchParams.get("parent")).toBe("wardenhq.xyz");
    const vod = new URL(twitchEmbedUrl("will_norbury", "1234", "localhost"));
    expect(vod.searchParams.get("video")).toBe("v1234");
    expect(vod.searchParams.has("channel")).toBe(false);
  });
  it("allows comments and replies up to 500 characters, never empty text", () => {
    expect(watchCommentBody.parse(" Hi ")).toBe("Hi");
    expect(watchCommentBody.safeParse("a".repeat(500)).success).toBe(true);
    expect(watchCommentBody.safeParse("a".repeat(501)).success).toBe(false);
    expect(watchCommentBody.safeParse("   ").success).toBe(false);
  });
});
