/**
 * Extracts the real failure reason from a Supabase edge function call.
 *
 * `supabase.functions.invoke()` throws a `FunctionsHttpError` for any non-2xx
 * response, and that error's own `message` is the generic
 * "Edge Function returned a non-2xx status code". The function's actual reason
 * (for example "Test emails can only be sent to your own address") is in the
 * response body, reachable through `error.context`.
 */
export async function edgeFunctionError(
  error: unknown,
  fallback = "The request failed",
): Promise<string> {
  const err = error as { context?: unknown; message?: string } | null | undefined;
  if (!err) return fallback;

  const context = err.context;
  if (context instanceof Response) {
    try {
      const body = (await context.json()) as { error?: unknown } | null;
      const message = body?.error;
      if (typeof message === "string" && message.trim()) return message.trim();
    } catch {
      /* the body was not JSON — fall through to the generic message */
    }
  }

  return typeof err.message === "string" && err.message.trim() ? err.message : fallback;
}
