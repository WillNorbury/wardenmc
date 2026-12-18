import { edgeFunctionError } from "@/lib/edge-function-error";

type SendResult = { ok?: boolean; queued?: number; failed?: number; error?: string } | null;

export async function changelogSendResult(data: SendResult, error: unknown): Promise<{ kind: "success" | "warning" | "error"; message: string }> {
  if (error) {
    const err = error as { name?: string; message?: string };
    if (err.name === "FunctionsFetchError" || err.name === "FunctionsRelayError" || /Failed to send a request|Failed to fetch|Load failed/i.test(err.message ?? "")) {
      return { kind: "warning", message: "Email result unconfirmed: the connection ended before confirmation. Some emails may already have been sent. Check Emails before trying again." };
    }
    return { kind: "error", message: await edgeFunctionError(error, "Email request failed") };
  }
  if (!data?.ok) return { kind: "error", message: data?.error ?? "Email request failed" };
  const queued = data.queued ?? 0;
  const failed = data.failed ?? 0;
  if (failed > 0) return { kind: "warning", message: `${queued} email requests accepted; ${failed} could not be completed. Check Emails before retrying.` };
  return { kind: "success", message: `${queued} email request${queued === 1 ? "" : "s"} accepted.` };
}