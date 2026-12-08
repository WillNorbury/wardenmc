import { describe, expect, it } from "vitest";

// Live integration tests: supply a temporary ordinary member's session and a
// temporary staff target. Tokens stay in process environment, never fixtures.
const url = process.env.STAFF_TEST_URL;
const key = process.env.STAFF_TEST_PUBLIC_KEY;
const token = process.env.STAFF_TEST_MEMBER_TOKEN;
const target = process.env.STAFF_TEST_TARGET;
const suite = url && key && token && target ? describe : describe.skip;

suite("private staff-status lookup", () => {
  async function lookup(accessToken: string) {
    const response = await fetch(`${url}/rest/v1/rpc/is_staff_user`, {
      method: "POST",
      headers: { apikey: key ?? "", Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ _uid: target }),
    });
    return { response, value: await response.json() };
  }

  it("returns false when an unrelated ordinary member checks staff", async () => {
    const { response, value } = await lookup(token ?? "");
    expect(response.status).toBe(200);
    expect(value).toBe(false);
  });

  it("does not reveal staff status to anonymous callers", async () => {
    const { response, value } = await lookup(key ?? "");
    expect(response.ok && value === true).toBe(false);
    expect([401, 403]).toContain(response.status);
  });
});