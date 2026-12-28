import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { isDiscordWebhookUrl } from "../../supabase/functions/_shared/discord-webhook-url";
import { resolveSiteInvite } from "../../supabase/functions/discord-invite/invites";
import { scrubEmails } from "../../supabase/functions/_shared/mask-email";
import { cleanModText, isServerMember, modDmContent } from "../../supabase/functions/_shared/discord-mod-dm";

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

describe("stream comments", () => {
  const migration = readFileSync("drizzle/migrations/0053_limit_watch_comment_reading_to_linked_channels.sql", "utf8");
  it("shows the public only comments for a linked member channel, and members their own", () => {
    expect(migration).toContain("user_id = (select auth.uid())");
    expect(migration).toContain("WHERE p.twitch_login = twitch_watch_comments.channel");
    expect(migration).not.toMatch(/USING\s*\(\s*true\s*\)/i);
  });
});

describe("server-owned records", () => {
  const migration = readFileSync("drizzle/migrations/0051_lock_timestamps_uploader_rankings_self_verification.sql", "utf8");
  it("sets the posting date on the server for everything members and visitors submit", () => {
    for (const table of ["community_clips", "clip_comments", "item_reviews", "mod_reviews", "applications", "ban_appeals", "contact_messages"]) {
      expect(migration).toContain(`CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.${table} `);
    }
  });
  it("keeps the recorded uploader of a staff file", () => {
    expect(migration).toContain("NEW.uploaded_by := OLD.uploaded_by;");
  });
  it("stops admins changing their own verified badge", () => {
    expect(migration).toContain("private.has_role(auth.uid(), 'admin'::app_role) AND auth.uid() <> OLD.id");
  });
  it("masks the address whenever a signed-in person chose the recipient", () => {
    const sendAppEmail = readFileSync("supabase/functions/send-app-email/index.ts", "utf8");
    expect(sendAppEmail).toContain("(callerChoseRecipient ? maskEmail(email) : email)");
  });
});

describe("more dates, favorites check and owner roles", () => {
  const migration = readFileSync("drizzle/migrations/0056_lock_more_dates_favorites_check_owner_roles.sql", "utf8");
  it("sets the date on the server for posts, plugins, releases, servers, organizations and profiles", () => {
    for (const table of ["posts", "plugins", "plugin_versions", "user_servers", "organizations", "profiles"]) {
      expect(migration).toContain(`CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.${table} `);
    }
  });
  it("requires a verified sign-in to add or remove a plugin favorite", () => {
    expect(migration).toContain("IF NOT public.current_device_session_verified() THEN");
    for (const action of ["INSERT", "UPDATE", "DELETE"]) {
      expect(migration).toMatch(new RegExp(`ON public\\.plugin_favorites\\s+AS RESTRICTIVE FOR ${action} TO authenticated`));
    }
  });
  it("lets only owners give, change or remove owner-level roles", () => {
    for (const action of ["INSERT", "UPDATE", "DELETE"]) {
      expect(migration).toMatch(new RegExp(`ON public\\.user_roles\\s+AS RESTRICTIVE FOR ${action} TO authenticated`));
    }
    expect(migration).toContain("role::text NOT IN ('owner', 'founder', 'star') OR private.has_role((SELECT auth.uid()), 'owner'::public.app_role)");
  });
});

describe("dates, device check and email history", () => {
  const migration = readFileSync("drizzle/migrations/0054_lock_dates_verified_applications_private_email_history.sql", "utf8");
  it("sets the posting date on the server for issues, tickets, replies, reports, scripts and reviews", () => {
    for (const table of ["issues", "support_tickets", "support_ticket_messages", "user_reports", "user_skripts", "reviews"]) {
      expect(migration).toContain(`CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.${table} `);
    }
  });
  it("requires the device check before anyone reads applications", () => {
    expect(migration).toMatch(/ON public\.applications\s+AS RESTRICTIVE FOR SELECT TO authenticated\s+USING \(\(SELECT public\.current_device_session_verified\(\)\)\)/);
  });
  it("never lets a signed-in person read a full address from email history", () => {
    for (const grant of migration.match(/GRANT SELECT \([^)]*\)/g) ?? []) {
      expect(grant).not.toMatch(/\b(recipient_email|sender_email|test_email|metadata)\b/);
    }
    for (const table of ["email_send_log", "news_email_deliveries", "admin_broadcast_logs"]) {
      expect(migration).toContain(`REVOKE SELECT ON public.${table} FROM anon, authenticated;`);
    }
  });
  it("masks addresses in stored error text", () => {
    expect(scrubEmails("alex@example.com: rejected for <sam@mail.co.uk>")).toBe("a***@example.com: rejected for <s***@mail.co.uk>");
  });
  it("only sends saved alerts to Discord", () => {
    for (const name of ["uptime-check", "maintenance-notify", "website-log-event"]) {
      expect(readFileSync(`supabase/functions/${name}/index.ts`, "utf8")).toContain(".filter(isDiscordWebhookUrl)");
    }
  });
});

describe("moderator messages sent by the Discord bot", () => {
  it("only reach members of the moderator's server", () => {
    expect(isServerMember({ members: { "111": {} } }, "111")).toBe(true);
    expect(isServerMember({ members: { "111": {} } }, "222")).toBe(false);
    expect(isServerMember(undefined, "111")).toBe(false);
  });
  it("say which server sent them", () => {
    expect(modDmContent("Block Party", "You received a warning.")).toBe("Sent by the moderators of the Discord server **Block Party**:\nYou received a warning.");
  });
  it("remove outside links but keep the network's own", () => {
    expect(cleanModText("claim at https://evil.example/x or discord.gg/abc")).toBe("claim at [link removed] or [link removed]");
    expect(cleanModText("https://warden.rip@evil.example")).toBe("[link removed]");
    expect(cleanModText("appeal at https://appeals.warden.rip")).toBe("appeal at https://appeals.warden.rip");
    expect(cleanModText("visit https://wardenhq.xyz/bot")).toBe("visit https://wardenhq.xyz/bot");
    expect(cleanModText("https://wardenhq.xyz@evil.example")).toBe("[link removed]");
  });
});
