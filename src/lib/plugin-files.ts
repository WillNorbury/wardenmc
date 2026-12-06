import { supabase } from "@/integrations/supabase/client";

/**
 * plugin-jars is a private bucket. Jar bytes are served after the
 * plugin-file-url edge function verifies the
 * plugin is published (or that the requester owns / administers it).
 */
function downloadResult(data: unknown): string | null {
  if (data instanceof Blob) {
    const url = URL.createObjectURL(data);
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return url;
  }
  if (data && typeof data === "object" && "url" in data && typeof data.url === "string") return data.url;
  return null;
}

/** Save authorized in-memory bytes with their filename; external links open normally. */
export function openPluginDownload(url: string, filename: string): void {
  if (!url.startsWith("blob:")) {
    window.open(url, "_blank", "noopener");
    return;
  }

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export function isInternalJarUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.includes("/storage/v1/object/") && url.includes("/plugin-jars/");
}

export async function getJarDownloadUrl(
  pathOrUrl: string | null | undefined,
): Promise<string | null> {
  if (!pathOrUrl) return null;
  // External links (GitHub, Modrinth, etc.) are used as-is.
  if (/^https?:\/\//i.test(pathOrUrl) && !isInternalJarUrl(pathOrUrl)) return pathOrUrl;

  const { data, error } = await supabase.functions.invoke("plugin-file-url", {
    body: { path: pathOrUrl },
  });
  return error ? null : downloadResult(data);
}

/**
 * Resolves a download URL for a plugin version without exposing the internal
 * storage path — the edge function looks the jar up server-side by version id.
 * Use this for anonymous/public downloads where jar_path is not visible.
 */
export async function getVersionJarDownloadUrl(
  versionId: string | null | undefined,
): Promise<string | null> {
  if (!versionId) return null;
  const { data, error } = await supabase.functions.invoke("plugin-file-url", {
    body: { version_id: versionId },
  });
  return error ? null : downloadResult(data);
}

// Resolve main files server-side as well, so paid access checks apply to links
// returned by the website regardless of whether the file is stored here.
export async function getPluginJarDownloadUrl(pluginId: string): Promise<string | null> {
  const { data, error } = await supabase.functions.invoke("plugin-file-url", { body: { plugin_id: pluginId } });
  return error ? null : downloadResult(data);
}
