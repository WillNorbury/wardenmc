/** Decode only AFTER the bearer token has been validated by auth.getUser(). */
export function verifiedTokenSession(token: string): { sessionId: string; aal2: boolean } | null {
  try {
    const payload = token.replace(/^Bearer\s+/i, "").split(".")[1];
    if (!payload) return null;
    const claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof claims.session_id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(claims.session_id)) return null;
    return { sessionId: claims.session_id, aal2: claims.aal === "aal2" };
  } catch {
    return null;
  }
}