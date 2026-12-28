// Moderator-written DMs go out in the bot's name, so they only reach members of
// the moderator's own server, say which server sent them, and cannot carry
// outside links.
const LINK = /(?:https?:\/\/|www\.|discord\.gg\/|discord(?:app)?\.com\/invite\/)[^\s)>\]]*/gi;

const isOwnSite = (link: string) => {
  try {
    const host = new URL(link).hostname.toLowerCase();
    return host === "wardenhq.xyz" || host.endsWith(".wardenhq.xyz") || host === "warden.rip" || host.endsWith(".warden.rip");
  } catch {
    return false;
  }
};

export function cleanModText(text: string, max = 400): string {
  return String(text ?? "").slice(0, max).replace(LINK, (link) => (isOwnSite(link) ? link : "[link removed]"));
}

/** Discord lists a picked user under `resolved.members` only if they are in this server. */
export function isServerMember(resolved: { members?: Record<string, unknown> } | undefined, userId: string): boolean {
  return !!userId && !!resolved?.members && Object.prototype.hasOwnProperty.call(resolved.members, userId);
}

export function modDmContent(serverName: string | null | undefined, message: string): string {
  const name = cleanModText(serverName ?? "", 100).replace(/[*_`~|\n]/g, "").trim();
  const from = name ? `the Discord server **${name}**` : "a Discord server you are in";
  return `Sent by the moderators of ${from}:\n${message}`.slice(0, 2000);
}
