import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";
import { changelogEntryUrl, publishedChangelogNumber } from "../../supabase/functions/_shared/changelog-links";

describe("Changelog email destination", () => {
  it("passes the update-number URL to the email template", async () => {
    const id = "11111111-1111-4111-8111-111111111111";
    let handler: ((req: Request) => Promise<Response>) | undefined;
    const invoke = vi.fn(async () => ({ data: {}, error: null }));
    const client = {
      auth: { getUser: async () => ({ data: { user: { id: "staff", email: "staff@example.test" } } }) },
      functions: { invoke },
      from: (table: string) => {
        const chain: any = { or: async () => ({ count: 233, error: null }), select: () => chain, eq: () => chain, in: () => chain, limit: async () => ({ data: table === "user_roles" ? [{ role: "owner" }] : [] }), maybeSingle: async () => ({ data: { id, title: "Chosen update", content: "Details", category: "feature", version: null, entry_date: "2026-12-26", created_at: "2026-12-26T00:00:00Z", published: true } }) };
        return chain;
      },
    };
    runInNewContext(ts.transpile(readFileSync("supabase/functions/notify-changelog/index.ts", "utf8").replace(/^import[^\n]*\n/gm, ""), { target: ts.ScriptTarget.ES2022 }), {
      createClient: () => client, changelogEntryUrl, publishedChangelogNumber, Response, console,
      Deno: { env: { get: () => "fixture" }, serve: (fn: typeof handler) => { handler = fn; } },
      setTimeout: (fn: () => void) => { fn(); return 0; },
    });
    if (!handler) throw new Error("Notification handler not registered");
    const response = await handler(new Request("https://example.test", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer fixture" }, body: JSON.stringify({ entryId: id, testEmail: "staff@example.test" }) }));
    expect(response.status).toBe(200);
    expect(invoke).toHaveBeenCalledWith("send-app-email", expect.objectContaining({ body: expect.objectContaining({ templateData: expect.objectContaining({ link: "https://warden.rip/changelog/234" }) }) }));
  });
});
