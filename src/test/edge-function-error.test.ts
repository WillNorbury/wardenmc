import { describe, expect, it } from "vitest";
import { edgeFunctionError } from "@/lib/edge-function-error";

const httpError = (payload: unknown, status = 403) => ({
  message: "Edge Function returned a non-2xx status code",
  context: new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  }),
});

describe("edgeFunctionError", () => {
  it("returns the reason the function sent instead of the generic status message", async () => {
    const error = httpError({ ok: false, error: "Test emails can only be sent to your own address" });

    await expect(edgeFunctionError(error)).resolves.toBe(
      "Test emails can only be sent to your own address",
    );
  });

  it("keeps the generic message when the body carries no reason", async () => {
    const error = httpError({ ok: false });

    await expect(edgeFunctionError(error)).resolves.toBe(
      "Edge Function returned a non-2xx status code",
    );
  });

  it("falls back to the supplied text when there is nothing to read", async () => {
    await expect(edgeFunctionError(null, "Failed to send")).resolves.toBe("Failed to send");
    await expect(
      edgeFunctionError({ context: new Response("nope", { status: 500 }) }, "Failed to send"),
    ).resolves.toBe("Failed to send");
  });
});
