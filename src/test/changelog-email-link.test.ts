import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";
describe("Disabled changelog emails", () => {
  it.each([
    { entryId: "existing-published-entry" },
    { entryId: "existing-draft", testEmail: "staff@example.test" },
  ])("does not send subscriber or test announcements: %j", async (body) => {
    let handler: ((req: Request) => Promise<Response>) | undefined;
    const createClient = vi.fn(() => { throw new Error("Disabled announcements must not access accounts or delivery services"); });
    runInNewContext(ts.transpile(readFileSync("supabase/functions/notify-changelog/index.ts", "utf8").replace(/^import[^\n]*\n/gm, ""), { target: ts.ScriptTarget.ES2022 }), {
      createClient, Response, corsHeaders: {},
      Deno: { serve: (fn: typeof handler) => { handler = fn; } },
    });
    if (!handler) throw new Error("Notification handler not registered");
    const response = await handler(new Request("https://example.test", { method: "POST", body: JSON.stringify(body) }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ disabled: true, sent: 0, queued: 0 });
    expect(createClient).not.toHaveBeenCalled();
  });
});
