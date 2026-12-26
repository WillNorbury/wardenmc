import { describe, expect, it } from "vitest";
import { deviceVerificationFailureMessage, readFailureBody } from "@/lib/device-verification-message";

describe("device verification failure message", () => {
  it.each(["unauthorized", "invalid_session", "session_expired"])("explains that %s requires a new sign-in", (error) => {
    expect(deviceVerificationFailureMessage({ error })).toBe("Your sign-in session has expired or is no longer valid. Sign out and sign back in to continue.");
  });
  it("tells the member how long to wait when emails are rate limited", () => {
    expect(deviceVerificationFailureMessage({ error: "verification_email_rate_limited", retry_after_seconds: 326 }))
      .toBe("We couldn't email your sign-in code because too many emails were sent recently. Try again in about 6 minutes.");
  });

  it("says the code email failed when no wait time is known", () => {
    expect(deviceVerificationFailureMessage({ error: "verification_email_unavailable" }))
      .toBe("We couldn't email your sign-in code. Try again in a moment.");
  });

  it("keeps the general message for unknown failures", () => {
    expect(deviceVerificationFailureMessage(null)).toContain("Verification is unavailable");
  });

  it("reads the reason from a failed function response", async () => {
    const error = { context: new Response(JSON.stringify({ error: "verification_email_rate_limited", retry_after_seconds: 60 }), { status: 503 }) };
    expect(await readFailureBody(error)).toEqual({ error: "verification_email_rate_limited", retry_after_seconds: 60 });
  });
});
