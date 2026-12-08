import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";

const SOURCE = "supabase/functions/admin-send-broadcast/index.ts";

type Fixture = {
  invoke: ReturnType<typeof vi.fn>;
  insert: ReturnType<typeof vi.fn>;
  run: (body: Record<string, unknown>) => Promise<Response>;
};

function fixture(options: {
  users?: Array<{ email: string; email_confirmed_at: string | null }>;
  listUsersError?: { message: string };
} = {}): Fixture {
  let handler: ((req: Request) => Promise<Response>) | undefined;
  const invoke = vi.fn(async () => ({ error: null }));
  const insert = vi.fn(async () => ({ error: null }));

  const users =
    options.users ??
    [
      { email: "owner@example.test", email_confirmed_at: "2026-12-01" },
      { email: "member@example.test", email_confirmed_at: "2026-12-01" },
      { email: "pending@example.test", email_confirmed_at: null },
    ];

  const from = vi.fn((table: string) => {
    const result =
      table === "user_roles"
        ? { data: [{ role: "owner" }] }
        : table === "suppressed_emails"
          ? { data: [] }
          : { data: [] };
    const chain: Record<string, unknown> = {
      then: (resolve: (v: unknown) => void) => Promise.resolve(result).then(resolve),
      insert,
    };
    for (const method of ["select", "eq", "in"]) chain[method] = () => chain;
    return chain;
  });

  const client = {
    from,
    rpc: vi.fn(async () => ({ error: null })),
    functions: { invoke },
    auth: {
      getUser: async () => ({ data: { user: { id: "owner", email: "owner@example.test" } } }),
      admin: {
        listUsers: async () =>
          options.listUsersError
            ? { data: null, error: options.listUsersError }
            : { data: { users } },
      },
    },
  };

  const source = readFileSync(SOURCE, "utf8").replace(/^import[^\n]*\n/gm, "");
  runInNewContext(ts.transpile(source, { target: ts.ScriptTarget.ES2022 }), {
    Deno: {
      env: { get: () => "test" },
      serve: (fn: typeof handler) => {
        handler = fn;
      },
    },
    createClient: () => client,
    Request,
    Response,
    Set,
    Date,
  });

  return {
    invoke,
    insert,
    run: async (body) => {
      if (!handler) throw new Error("Missing handler");
      return handler(
        new Request("https://example.test", {
          method: "POST",
          body: JSON.stringify({ subject: "Subject", message: "Message", ...body }),
        }),
      );
    },
  };
}

describe("Direct (test) broadcast recipients", () => {
  it("sends to another member's confirmed address, not just the sender's own", async () => {
    const f = fixture();

    const response = await f.run({ category: "test", testEmail: "member@example.test" });
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({ ok: true, total: 1, queued: 1 });
    expect(f.invoke).toHaveBeenCalledTimes(1);
    expect(f.invoke.mock.calls[0][1].body.recipientEmail).toBe("member@example.test");
  });

  it("refuses an address that is not a site account", async () => {
    const f = fixture();

    const response = await f.run({ category: "test", testEmail: "outsider@example.test" });
    const payload = await response.json();

    expect(response.status).toBe(400);
    expect(payload.error).toContain("not a confirmed site account");
    expect(f.invoke).not.toHaveBeenCalled();
    expect(f.insert).not.toHaveBeenCalled();
  });

  it("refuses an account that has not confirmed its address", async () => {
    const f = fixture();

    const response = await f.run({ category: "test", testEmail: "pending@example.test" });

    expect(response.status).toBe(400);
    expect(f.invoke).not.toHaveBeenCalled();
  });

  it("fails closed when the account directory cannot be read", async () => {
    const f = fixture({ listUsersError: { message: "Directory unavailable" } });

    const response = await f.run({ category: "test", testEmail: "member@example.test" });

    expect(response.status).toBe(500);
    expect(f.invoke).not.toHaveBeenCalled();
  });

  it("keeps the same registered-account rule for BCC copies", async () => {
    const f = fixture();

    const response = await f.run({
      category: "test",
      testEmail: "member@example.test",
      bcc: ["outsider@example.test"],
    });

    expect(response.status).toBe(400);
    expect((await response.json()).error).toContain("not a registered account");
    expect(f.invoke).not.toHaveBeenCalled();
  });
});
