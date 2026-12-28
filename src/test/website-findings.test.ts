import { readFileSync } from "node:fs";
import { Blob as NodeBlob } from "node:buffer";
import { createRequire } from "node:module";
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";
import { verifiedTokenSession } from "../../supabase/functions/_shared/device-session";
import { downloadResponse } from "../../supabase/functions/_shared/download-response";

const sessionId = "11111111-1111-4111-8111-111111111111";
const token = (claims: unknown) => `header.${btoa(JSON.stringify(claims))}.signature`;

function handler(name: string, dependencies: Record<string, unknown>) {
  let run: (req: Request) => Promise<Response> = async () => new Response("not mounted", { status: 500 });
  const source = readFileSync(`supabase/functions/${name}/index.ts`, "utf8").replace(/^import[^\n]*\n/gm, "");
  runInNewContext(ts.transpile(source, { target: ts.ScriptTarget.ES2022 }), {
    Deno: { env: { get: () => "test-config" }, serve: (fn: typeof run) => { run = fn; } },
    Response, Request, URL, Date, TextEncoder, crypto: webcrypto, atob, corsHeaders: {}, console: { error: vi.fn() },
    verifiedTokenSession, downloadResponse, ...dependencies,
  });
  return (body: unknown) => run(new Request("https://example.test", { method: "POST", headers: { Authorization: `Bearer ${token({ session_id: sessionId, aal: "aal1" })}` }, body: JSON.stringify(body) }));
}

function chain(result: unknown) {
  const q: Record<string, unknown> = {};
  for (const key of ["select", "eq", "is", "gt", "order", "limit", "in", "delete"]) q[key] = () => q;
  q.maybeSingle = async () => result;
  q.single = async () => result;
  q.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve);
  return q;
}

describe("website finding protections", () => {
  it.each([
    ["admin", 403, 0],
    ["owner", 200, 1],
  ])("lets only an owner change a member's sign-in email (%s)", async (role, status, changes) => {
    const updateUserById = vi.fn(async () => ({ data: { user: { email: "new@example.test" } }, error: null }));
    const createClient = () => ({ from: () => chain({ data: [{ role }] }), auth: { getUser: async () => ({ data: { user: { id: "caller" } }, error: null }), admin: { getUserById: async () => ({ data: { user: { email: "old@example.test" } } }), updateUserById } }, functions: { invoke: async () => ({}) } });
    const run = handler("admin-update-user-email", { createClient });
    expect((await run({ user_id: "member", email: "new@example.test" })).status).toBe(status);
    expect(updateUserById).toHaveBeenCalledTimes(changes);
  });

  it("binds verification to the signed session ID, not a chosen body identifier", () => {
    expect(verifiedTokenSession(`Bearer ${token({ session_id: sessionId, aal: "aal2" })}`)).toEqual({ sessionId, aal2: true });
    expect(verifiedTokenSession(token({ session_id: "chosen-session", aal: "aal2" }))).toBeNull();
    expect(verifiedTokenSession("not-a-token")).toBeNull();
  });

  it("does not trust a device or approve a session when email delivery fails", async () => {
    const trust = vi.fn(), approve = vi.fn();
    const from = (table: string) => table === "trusted_devices" ? { ...chain({ data: null }), upsert: trust } : table === "verified_device_sessions" ? { upsert: approve } : table === "login_verifications" ? { ...chain({ data: null }), insert: () => chain({ data: { id: "verification" }, error: null }) } : { ...chain({ data: null }) };
    const run = handler("device-verify", { createClient: () => ({ from, auth: { getClaims: async () => ({ data: { claims: { sub: "member" } }, error: null }), getUser: async () => ({ data: { user: { id: "member", email: "test@example.test" } } }) } }), sendTemplateEmail: async () => ({ sent: false }) });
    const result = await run({ action: "check", device_id: "new-device", session_id: "forged-session" });
    expect(result.status).toBe(503);
    expect(trust).not.toHaveBeenCalled();
    expect(approve).not.toHaveBeenCalled();
  });

  it("writes the validated session only after a current trusted-device check", async () => {
    const approve = vi.fn(async () => ({ error: null }));
    const device = { id: "device-row", trusted_until: new Date(Date.now() + 30_000).toISOString(), ip: null };
    const from = (table: string) => table === "trusted_devices" ? { ...chain({ data: device }), update: () => chain({ error: null }) } : { upsert: approve };
    const run = handler("device-verify", { createClient: () => ({ from, auth: { getClaims: async () => ({ data: { claims: { sub: "member" } }, error: null }), getUser: async () => ({ data: { user: { id: "member" } } }) } }) });
    expect((await run({ action: "check", device_id: "trusted-device", session_id: "forged-session" })).status).toBe(200);
    expect(approve).toHaveBeenCalledWith(expect.objectContaining({ session_id: sessionId, user_id: "member", device_id: "trusted-device" }), { onConflict: "session_id" });
  });

  it("does not fetch a withdrawn Skript for a former staff member", async () => {
    let published = true;
    const download = vi.fn(async () => ({ data: new NodeBlob(["script bytes"]) }));
    const createClient = () => ({ from: (table: string) => chain({ data: table === "user_skripts" ? { id: "script", uploaded_by: "creator", published, storage_path: "creator/test.sk", filename: "test.sk" } : null }), auth: { getUser: async () => ({ data: { user: { id: "former-staff" } } }) }, storage: { from: () => ({ download }) } });
    const run = handler("skript-file-url", { createClient });
    const allowed = await run({ skript_id: "script" });
    expect(allowed.status).toBe(200);
    expect(await allowed.text()).toBe("script bytes");
    published = false;
    expect((await run({ skript_id: "script" })).status).toBe(403);
    expect(download).toHaveBeenCalledOnce();
  });

  it("does not reuse a paid-file approval after it is revoked", async () => {
    let approved = true;
    const download = vi.fn(async () => ({ data: new NodeBlob(["paid bytes"]) }));
    const createClient = () => ({ from: (table: string) => chain({ data: table === "plugins" ? { id: "plugin", user_id: "creator", published: true, price: 10, jar_path: "creator/test.jar" } : table === "plugin_download_entitlements" && approved ? { plugin_id: "plugin" } : null }), rpc: async () => ({ data: true }), auth: { getUser: async () => ({ data: { user: { id: "buyer" } } }) }, storage: { from: () => ({ download }) } });
    const run = handler("plugin-file-url", { createClient });
    expect((await run({ plugin_id: "plugin" })).status).toBe(200);
    approved = false;
    expect((await run({ plugin_id: "plugin" })).status).toBe(403);
    expect(download).toHaveBeenCalledOnce();
  });

  it("rejects private, mapped, loopback and mixed DNS database destinations", async () => {
    const source = readFileSync("supabase/functions/_shared/mysql-destination.ts", "utf8").replace(/^import[^\n]*\n/gm, "");
    const module = { exports: {} as { resolveMysqlDestination: (host: string, port: number) => Promise<string> } };
    const dns = vi.fn(async (_host: string, type: string) => type === "A" ? ["8.8.8.8", "127.0.0.1"] : []);
    const require = createRequire(import.meta.url);
    runInNewContext(ts.transpile(source, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }), { exports: module.exports, ipaddr: require("ipaddr.js"), Deno: { resolveDns: dns } });
    const resolve = module.exports.resolveMysqlDestination;
    for (const host of ["127.0.0.1", "10.1.1.1", "169.254.169.254", "::1", "::ffff:127.0.0.1"]) await expect(resolve(host, 3306)).rejects.toThrow();
    await expect(resolve("database.example.test", 3306)).rejects.toThrow();
    await expect(resolve("8.8.8.8", 3306)).resolves.toBe("8.8.8.8");
    await expect(resolve("8.8.8.8", 65536)).rejects.toThrow();
  });
});