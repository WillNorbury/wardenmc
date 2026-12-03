/** Delivers already-authorized bytes; no bearer link survives revocation. */
export function downloadResponse(blob: Blob, filename: string, cors: Record<string, string>) {
  const safeName = filename.replace(/[\r\n"\\]/g, "_");
  return new Response(blob, {
    headers: {
      ...cors,
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}