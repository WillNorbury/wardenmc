import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";
import { memberAllowsEmail } from "../../supabase/functions/_shared/email-opt-outs";
import { maskEmail, scrubEmails } from "../../supabase/functions/_shared/mask-email";

class MockEmailAPIError extends Error {}

function loadEdgeFunction(name: string, context: Record<string, unknown>) {
  let handler: ((req: Request) => Promise<Response>) | undefined;
  const source = readFileSync(`supabase/functions/${name}/index.ts`, "utf8").replace(/^import[^\n]*\n/gm, "");
  runInNewContext(ts.transpile(source, { target: ts.ScriptTarget.ES2022 }), {
    Deno: {
      env: { get: () => "test-config" },
      serve: (fn: typeof handler) => { handler = fn; },
    },
    Request,
    Response,
    Date,
    Set,
    Map,
    crypto,
    atob,
    corsHeaders: {},
    maskEmail,
    scrubEmails,
    EmailAPIError: MockEmailAPIError,
    console: { log: vi.fn(), error: vi.fn() },
    ...context,
  });
  return async (body: Record<string, unknown>) => {
    if (!handler) throw new Error("Missing handler");
    return handler(new Request("https://example.test", {
      method: "POST",
      headers: { Authorization: "Bearer user" },
      body: JSON.stringify(body),
    }));
  };
}

function loadTemplateSender(sendLovableEmail: unknown) {
  const module = { exports: {} as Record<string, unknown> };
  const source = readFileSync("supabase/functions/_shared/transactional-email-templates/send-email.ts", "utf8").replace(/^import[\s\S]*?from ['"][^'"]+['"];?\r?\n/gm, "");
  runInNewContext(ts.transpile(source, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }), {
    module,
    exports: module.exports,
    Deno: { env: { get: (key: string) => key === "LOVABLE_API_KEY" ? "test-key" : undefined } },
    React: { createElement: () => ({}) },
    renderAsync: async (_element: unknown, options?: { plainText?: boolean }) => options?.plainText ? "plain text" : "<p>html</p>",
    EmailAPIError: MockEmailAPIError,
    sendLovableEmail,
    TEMPLATES: { "login-verification": { component: () => null, subject: "Your verification code" } },
    crypto: { randomUUID: () => "test-idempotency-key" },
  });
  return module.exports.sendTemplateEmail as (templateName: string, to: string) => Promise<{ sent: boolean; messageId?: string }>;
}

function notifyPostFixture(preferences?: Record<string, unknown>) {
  const sendTemplateEmail = vi.fn(async (): Promise<{ sent: boolean; messageId?: string }> => ({ sent: true }));
  const postRows = [
    { id: "reply", user_id: "replier", content: "Reply", reply_to: "parent", created_at: new Date().toISOString() },
    { id: "parent", user_id: "author", content: "Original" },
  ];
  const from = vi.fn((table: string) => {
    const q: Record<string, unknown> = {};
    q.select = () => q;
    q.eq = () => q;
    q.maybeSingle = async () => {
      if (table === "posts") return { data: postRows.shift() ?? null };
      if (table === "profiles") return { data: { display_name: "Member", mc_username: null } };
      if (table === "profiles_private") return { data: preferences === undefined ? null : { preferences } };
      throw new Error(`Unexpected table: ${table}`);
    };
    return q;
  });
  const client = {
    from,
    auth: {
      getUser: async () => ({ data: { user: { id: "replier", email: "replier@example.test" } } }),
      admin: {
        getUserById: async (id: string) => ({ data: { user: { email: `${id}@example.test` } } }),
      },
    },
  };
  const run = loadEdgeFunction("notify-post", {
    createClient: () => client,
    memberAllowsEmail,
    sendTemplateEmail,
  });
  return { run, sendTemplateEmail };
}

describe("post reply notifications", () => {
  it("emails the parent author when they have never saved email preferences", async () => {
    const f = notifyPostFixture();
    const response = await f.run({ postId: "reply" });

    expect(response.status).toBe(200);
    expect(f.sendTemplateEmail).toHaveBeenCalledWith(
      "post-reply",
      "author@example.test",
      expect.any(Object),
    );
  });

  it("does not email the parent author after they unsubscribe", async () => {
    const f = notifyPostFixture({ email_subscribed: false });
    const response = await f.run({ postId: "reply" });

    expect(response.status).toBe(200);
    expect(f.sendTemplateEmail).not.toHaveBeenCalledWith(
      "post-reply",
      expect.anything(),
      expect.anything(),
    );
  });
});

function staffEmailFixture(templateName: string, storedAddress = true) {
  const sendTemplateEmail = vi.fn(async (): Promise<{ sent: boolean; messageId?: string }> => ({ sent: true }));
  const listUsers = vi.fn(async () => ({ data: { users: [] } }));
  const insert = vi.fn(async () => ({ error: null }));
  const client = {
    from: () => ({ insert, select: () => ({ ilike: () => ({ limit: async () => ({ data: storedAddress ? [{ id: "x" }] : [] }) }) }) }),
    rpc: async () => ({ data: true }),
    auth: {
      getUser: async () => ({ data: { user: { id: "admin", email: "admin@example.test" } } }),
      admin: { listUsers },
    },
  };
  const run = loadEdgeFunction("send-app-email", {
    createClient: () => client,
    sendTemplateEmail,
    emailAllows: async () => true,
  });
  return {
    run: () => run({ templateName, recipientEmail: "guest@example.test", templateData: {} }),
    sendTemplateEmail,
    listUsers,
    insert,
  };
}

describe("staff transactional replies", () => {
  it("blocks direct changelog template sends without affecting other email templates", async () => {
    const f = staffEmailFixture("changelog-update");
    const response = await f.run();

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ sent: false, skipped: true, reason: "changelog_email_disabled" });
    expect(f.sendTemplateEmail).not.toHaveBeenCalled();
    expect(f.listUsers).not.toHaveBeenCalled();
  });

  it.each(["contact-reply"])("allows %s to reach a guest address", async (templateName) => {
    const f = staffEmailFixture(templateName);
    const response = await f.run();

    expect(response.status).toBe(200);
    expect(f.sendTemplateEmail).toHaveBeenCalledWith(
      templateName,
      "guest@example.test",
      expect.any(Object),
    );
    expect(f.listUsers).not.toHaveBeenCalled();
  });

  it.each(["contact-reply", "ban-appeal-status"])("blocks %s to an address nobody wrote in from", async (templateName) => {
    const f = staffEmailFixture(templateName, false);
    const response = await f.run();

    expect(response.status).toBe(403);
    expect(f.sendTemplateEmail).not.toHaveBeenCalled();
  });

  it("returns and stores the provider message ID for delivery tracking", async () => {
    const f = staffEmailFixture("contact-reply");
    f.sendTemplateEmail.mockResolvedValue({ sent: true, messageId: "provider-message-1" });

    const response = await f.run();

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ sent: true, messageId: "provider-message-1" });
    expect(f.insert).toHaveBeenCalledWith(expect.objectContaining({ status: "sent", message_id: "provider-message-1" }));
  });

  it("keeps unrelated staff templates restricted to confirmed members", async () => {
    const f = staffEmailFixture("ticket-reply");
    const response = await f.run();

    expect(response.status).toBe(403);
    expect(f.sendTemplateEmail).not.toHaveBeenCalled();
  });
});

describe("transactional email delivery", () => {
  it("returns a successful provider response with its message ID", async () => {
    const sendLovableEmail = vi.fn(async () => ({ message_id: "provider-message-1" }));
    const sendTemplateEmail = loadTemplateSender(sendLovableEmail);

    await expect(sendTemplateEmail("login-verification", "member@example.test")).resolves.toEqual({
      sent: true,
      messageId: "provider-message-1",
    });
    expect(sendLovableEmail).toHaveBeenCalledOnce();
    expect(sendLovableEmail).toHaveBeenCalledWith(expect.objectContaining({
      sender_domain: "notify.wardenhq.xyz",
      from: "Warden Network <noreply@wardenhq.xyz>",
    }), expect.any(Object));
  });
});
