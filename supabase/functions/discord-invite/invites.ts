// Invite lookups are limited to the network's own Discord invites, so the
// site cannot be used to look up arbitrary servers.
export const SITE_INVITE_CODES = ["V8xYY2DasZ", "vmwhHENJSc"] as const;

export function resolveSiteInvite(input: string | null | undefined): string | null {
  const raw = (input ?? "").trim();
  if (!raw) return SITE_INVITE_CODES[0];
  const match = raw.match(/^(?:https:\/\/(?:www\.)?(?:discord\.gg|discord(?:app)?\.com\/invite)\/)?([A-Za-z0-9-]{2,32})\/?$/i);
  if (!match) return null;
  return SITE_INVITE_CODES.find((code) => code === match[1]) ?? null;
}
