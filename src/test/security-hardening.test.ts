import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { isDiscordWebhookUrl } from "../../supabase/functions/_shared/discord-webhook-url";
import { resolveSiteInvite } from "../../supabase/functions/discord-invite/invites";

describe("outage webhook destinations", () => {
  it("accepts a Discord webhook link", () => {
    expect(isDiscordWebhookUrl("https://discord.com/api/webhooks/123456789/abc_DEF-123")).toBe(true);
  });
  it.each([
    "http://discord.com/api/webhooks/123/abc",
    "https://169.254.169.254/latest/meta-data",
    "https://localhost/api/webhooks/123/abc",
    "https://discord.com.evil.example/api/webhooks/123/abc",
    "https://user@discord.com/api/webhooks/123/abc",
    "https://discord.com/api/users/@me",
    "",
    null,
  ])("rejects %s", (url) => {
    expect(isDiscordWebhookUrl(url)).toBe(false);
  });
});

describe("Discord invite lookups", () => {
  it("uses the network invite when none is given", () => {
    expect(resolveSiteInvite("")).toBe("V8xYY2DasZ");
  });
  it("accepts the network's own invites as codes or links", () => {
    expect(resolveSiteInvite("vmwhHENJSc")).toBe("vmwhHENJSc");
    expect(resolveSiteInvite("https://discord.gg/V8xYY2DasZ")).toBe("V8xYY2DasZ");
  });
  it("refuses any other server's invite", () => {
    expect(resolveSiteInvite("someOtherServer")).toBeNull();
    expect(resolveSiteInvite("https://discord.gg/minecraft")).toBeNull();
    expect(resolveSiteInvite("https://example.com/V8xYY2DasZ")).toBeNull();
  });
});

describe("email and account safeguards", () => {
  const sendAppEmail = readFileSync("supabase/functions/send-app-email/index.ts", "utf8");
  it("keeps free-text broadcasts on the audited sender only", () => {
    expect(sendAppEmail).toContain("if (INTERNAL_ONLY_TEMPLATES.has(templateName)) return forbidden()");
  });
  it("only sends news tests to a confirmed address", () => {
    expect(readFileSync("supabase/functions/notify-news/index.ts", "utf8")).toContain("!userData.user.email_confirmed_at ||");
  });
  it("asks for the current password when changing it", () => {
    expect(readFileSync("src/pages/Profile.tsx", "utf8")).toContain("current_password: currentPassword");
  });
});
