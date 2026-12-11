import { describe, it, expect } from "vitest";
import { cleanOutgoing, formatOutgoing, toChatMessages } from "../../supabase/functions/minecraft-chat/format";

describe("minecraft chat bridge", () => {
  it("blocks mass mentions and overlong messages", () => {
    expect(cleanOutgoing("hi @everyone")).toEqual({ ok: true, text: "hi @\u200beveryone" });
    expect(cleanOutgoing("x".repeat(257)).ok).toBe(false);
    expect(cleanOutgoing("   ").ok).toBe(false);
  });
  it("shows website messages under the member's Minecraft name", () => {
    const raw = [{ id: "2", type: 0, content: formatOutgoing("Steve", "hello"), timestamp: "t", author: { username: "WardenBot" } },
                 { id: "1", type: 0, content: "gg", timestamp: "t", author: { username: "Alex" } }];
    const out = toChatMessages(raw);
    expect(out.map((m) => m.author)).toEqual(["Alex", "Steve"]);
    expect(out[1]).toMatchObject({ content: "hello", fromWebsite: true });
  });
});
