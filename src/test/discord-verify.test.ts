import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";
import { completeDeferredReply } from "../../supabase/functions/_shared/discord-deferred";
import * as model from "../../supabase/functions/_shared/discord-modules-model";
import { DEFAULT_REPLY_TEXTS } from "../../supabase/functions/_shared/discord-reply-texts";
import { RESERVED_CUSTOM_COMMAND_NAMES } from "../../supabase/functions/_shared/discord-custom-commands-model";
import {
  identifyBot,
  parseVerifySettings,
  runVerifyCommand,
  verifyRegistration,
  verifyRoleProblem,
} from "../../supabase/functions/_shared/discord-verify";

const guild = "111111111111111111";
const user = "222222222222222222";
const role = "333333333333333333";
const body = { guild_id: guild, member: { user: { id: user }, roles: [] as string[] } };
const on = { enabled: true, role_id: role };

describe("verify settings", () => {
  it("defaults to off with no role", () => {
    expect(model.MODULE_IDS).toContain("verify");
    expect(model.defaultModuleSettings("verify")).toEqual({ enabled: false, role_id: null });
  });

  it("rejects enabling without a role and accepts a complete or disabled setup", () => {
    expect(parseVerifySettings({ enabled: true, role_id: null }).ok).toBe(false);
    expect(parseVerifySettings({ enabled: true }).ok).toBe(false);
    expect(parseVerifySettings({ enabled: "yes", role_id: role }).ok).toBe(false);
    expect(parseVerifySettings({ enabled: false, role_id: "nope" }).ok).toBe(false);
    expect(parseVerifySettings(on)).toEqual({ ok: true, settings: on });
    expect(parseVerifySettings({ enabled: false, role_id: null })).toEqual({ ok: true, settings: { enabled: false, role_id: null } });
  });

  it("rejects @everyone, unknown, managed and staff roles", () => {
    const roles = [
      { id: guild, permissions: "0" },
      { id: role, permissions: "1024" },
      { id: "444444444444444444", managed: true, permissions: "0" },
      { id: "555555555555555555", permissions: "8" },
    ];
    expect(verifyRoleProblem(role, guild, roles)).toBeNull();
    expect(verifyRoleProblem(guild, guild, roles)).toContain("@everyone");
    expect(verifyRoleProblem("999999999999999999", guild, roles)).toContain("does not exist");
    expect(verifyRoleProblem("444444444444444444", guild, roles)).toContain("bot or integration");
    expect(verifyRoleProblem("555555555555555555", guild, roles)).toContain("staff permissions");
  });

  it.each([
    ["voice mute", 22], ["voice deafen", 23], ["voice move", 24], ["manage nicknames", 27], ["manage threads", 34], ["timeout", 40],
  ])("rejects a role that can %s", (_label, bit) => {
    const roles = [{ id: role, permissions: String(1n << BigInt(bit)) }];
    expect(verifyRoleProblem(role, guild, roles)).toContain("staff permissions");
  });

  it("reserves and registers /verify with no options", () => {
    expect(RESERVED_CUSTOM_COMMAND_NAMES.has("verify")).toBe(true);
    expect(verifyRegistration).toEqual({ name: "verify", description: "Verify yourself to get access to this server", type: 1, dm_permission: false });
  });
});

async function run(settings: unknown, discordStatus = 204, memberRoles: string[] = []) {
  const addRole = vi.fn(async () => new Response(null, { status: discordStatus }));
  const response = await runVerifyCommand(
    { ...body, member: { user: { id: user }, roles: memberRoles } },
    { load: async () => settings, addRole, text: (key) => DEFAULT_REPLY_TEXTS[key] },
  );
  const { data } = await response.json();
  expect(data.flags).toBe(64);
  expect(data.allowed_mentions).toEqual({ parse: [] });
  return { content: data.content as string, addRole };
}

describe("/verify replies", () => {
  it.each([null, { enabled: false, role_id: role }, { enabled: true, role_id: null }])("says it is not set up for %o", async (settings) => {
    const result = await run(settings);
    expect(result.content).toBe("Verification isn't set up on this server.");
    expect(result.addRole).not.toHaveBeenCalled();
  });

  it("gives the role and confirms", async () => {
    const result = await run(on);
    expect(result.content).toBe("You're verified!");
    expect(result.addRole).toHaveBeenCalledWith(guild, user, role);
  });

  it("says when the member already has the role", async () => {
    const result = await run(on, 204, [role]);
    expect(result.content).toBe("You're already verified!");
    expect(result.addRole).not.toHaveBeenCalled();
  });

  it("asks for a server admin when Discord refuses", async () => {
    const { content } = await run(on, 403);
    expect(content).toContain("ask a server admin");
    expect(content).toContain("Manage Roles");
  });

  it("does not claim success or 'not set up' when something fails", async () => {
    expect((await run(on, 500)).content).toBe(DEFAULT_REPLY_TEXTS.verify_failed);
    const response = await runVerifyCommand(body, {
      load: async () => { throw new Error("database down"); },
      addRole: vi.fn(),
      text: (key) => DEFAULT_REPLY_TEXTS[key],
    });
    expect((await response.json()).data.content).toBe(DEFAULT_REPLY_TEXTS.verify_failed);
  });

  it("stays private through the deferred reply: one edit, no public follow-up", async () => {
    const request = vi.fn(async () => new Response("{}"));
    // The test browser environment lacks AbortSignal.timeout, which the sender uses.
    vi.stubGlobal("AbortSignal", { timeout: () => undefined });
    await completeDeferredReply(
      { application_id: "app", token: "t" },
      () => runVerifyCommand(body, { load: async () => on, addRole: async () => new Response(null, { status: 204 }), text: (key) => DEFAULT_REPLY_TEXTS[key] }),
      request,
    );
    expect(request).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});

describe("which bot signed", () => {
  it("only accepts the key that verifies the signature", () => {
    expect(identifyBot((k) => k === "main", "main", "test")).toBe("main");
    expect(identifyBot((k) => k === "test", "main", "test")).toBe("test");
    expect(identifyBot(() => false, "main", "test")).toBeNull();
    expect(identifyBot((k) => k === "test", "main", null)).toBeNull();
  });
});

// Execute the real dashboard API with only Discord and the database replaced.
const source = readFileSync("supabase/functions/discord-modules-api/index.ts", "utf8");
const code = ts.transpileModule(source.replace(/^import[\s\S]*?from ['"][^'"]+['"];?\r?\n/gm, ""), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;

function api(testBot: { token: string } | null = null) {
  let handler: ((request: Request) => Promise<Response>) | undefined;
  const upsert = vi.fn(async () => ({ error: null }));
  const fetch = vi.fn(async (url: string, options?: { headers?: Record<string, string> }) => {
    // With a test bot configured, only the test bot is in this server.
    if (testBot && options?.headers?.Authorization !== `Bot ${testBot.token}`) return new Response("{}", { status: 404 });
    if (url.endsWith("/roles")) return Response.json([{ id: guild, permissions: "0" }, { id: role, permissions: "0" }, { id: "444444444444444444", managed: true, permissions: "0" }]);
    if (url.includes("/members/")) return Response.json({ roles: [] });
    return Response.json({ owner_id: user });
  });
  const deps = {
    Deno: { env: { get: () => "dashboard-secret" }, serve: (fn: typeof handler) => { handler = fn; } },
    createClient: () => ({ from: () => ({ upsert }) }),
    corsHeaders: {},
    getDiscordBotToken: async () => "main-token",
    getTestBot: () => testBot,
    isValidGuildId: model.isValidDiscordId,
    isAboutChannel: () => false,
    sanitizeAboutSettings: () => ({}),
    parseVerifySettings,
    verifyRoleProblem,
    MODULE_IDS: model.MODULE_IDS,
    buildNativeAutoModRules: model.buildNativeAutoModRules,
    canManageGuildWithRoles: model.canManageGuildWithRoles,
    defaultModuleSettings: model.defaultModuleSettings,
    isValidDiscordId: model.isValidDiscordId,
    sanitizeModuleSettings: model.sanitizeModuleSettings,
    fetch,
    AbortSignal: { timeout: () => undefined },
  };
  new Function(...Object.keys(deps), code)(...Object.values(deps));
  const put = (settings: unknown, secret = "dashboard-secret") => handler!(new Request("https://example.test", {
    method: "PUT",
    headers: { "x-dashboard-secret": secret },
    body: JSON.stringify({ guild_id: guild, user_id: user, module: "verify", settings }),
  }));
  return { put, upsert, fetch };
}

describe("dashboard API for verify", () => {
  it("saves a valid role", async () => {
    const f = api();
    const response = await f.put(on);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ module: "verify", settings: on });
    expect(f.upsert).toHaveBeenCalledTimes(1);
  });

  it.each([
    { enabled: true, role_id: null },
    { enabled: true, role_id: guild },
    { enabled: true, role_id: "444444444444444444" },
    { enabled: false, role_id: "999999999999999999" },
  ])("rejects and does not save %o", async (settings) => {
    const f = api();
    expect((await f.put(settings)).status).toBe(400);
    expect(f.upsert).not.toHaveBeenCalled();
  });

  it("keeps the secret check", async () => {
    const f = api();
    expect((await f.put(on, "wrong")).status).toBe(401);
    expect(f.fetch).not.toHaveBeenCalled();
  });

  it("checks a test-bot-only server with the test bot's token", async () => {
    const f = api({ token: "second-token" });
    expect((await f.put(on)).status).toBe(200);
    expect(f.fetch).toHaveBeenLastCalledWith(expect.stringContaining("/roles"), expect.objectContaining({ headers: { Authorization: "Bot second-token" } }));
  });
});
