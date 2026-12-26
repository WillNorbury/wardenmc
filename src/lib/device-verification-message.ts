type FailureBody = { error?: string; retry_after_seconds?: number } | null | undefined;

/** Explains why the sign-in code could not be sent, in the member's words. */
export function deviceVerificationFailureMessage(body: FailureBody): string {
  if (body?.error === "unauthorized" || body?.error === "invalid_session" || body?.error === "session_expired") {
    return "Your sign-in session has expired or is no longer valid. Sign out and sign back in to continue.";
  }
  if (body?.error === "verification_email_rate_limited") {
    const seconds = Number(body.retry_after_seconds);
    const minutes = Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds / 60) : 1;
    return `We couldn't email your sign-in code because too many emails were sent recently. Try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`;
  }
  if (body?.error === "verification_email_unavailable") {
    return "We couldn't email your sign-in code. Try again in a moment.";
  }
  return "Verification is unavailable. Try again, or sign out and sign back in.";
}

/** Reads the JSON body from a failed function call, when there is one. */
export async function readFailureBody(error: unknown): Promise<FailureBody> {
  const context = (error as { context?: { clone?: () => { json: () => Promise<unknown> } } } | null)?.context;
  if (!context?.clone) return null;
  try {
    return (await context.clone().json()) as FailureBody;
  } catch {
    return null;
  }
}
