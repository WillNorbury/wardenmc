import { describe, expect, it } from "vitest";
import { changelogSendResult } from "@/lib/changelog-send-result";

describe("Changelog send results", () => {
  it("does not call a lost response a confirmed failure", async () => {
    const result = await changelogSendResult(null, { name: "FunctionsFetchError", message: "Failed to send a request to the Edge Function" });
    expect(result.kind).toBe("warning");
    expect(result.message).toContain("may already have been sent");
  });
  it("reports partial results rather than complete success", async () => {
    expect(await changelogSendResult({ ok: true, queued: 8, failed: 2 }, null)).toEqual({ kind: "warning", message: "8 email requests accepted; 2 could not be completed. Check Emails before retrying." });
  });
  it("preserves confirmed refusals", async () => {
    expect(await changelogSendResult(null, { context: new Response(JSON.stringify({ error: "Unauthorized" })) })).toEqual({ kind: "error", message: "Unauthorized" });
  });
  it("reports acceptance without claiming delivery", async () => {
    expect(await changelogSendResult({ ok: true, queued: 1, failed: 0 }, null)).toEqual({ kind: "success", message: "1 email request accepted." });
  });
});