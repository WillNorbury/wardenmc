/** Custom addresses cannot shadow existing website sections. */
export const RESERVED_APPLICATION_SECTIONS = [".lovable", "404", "4dupe", "account", "admin", "api", "appeal", "applications", "apply", "assets", "auth", "ban-appeals", "bot", "cart", "changelog", "chat", "checkout", "clip-share", "clips", "community", "connect", "creator-hub", "dashboard", "discord", "discover", "dupeh", "eclipsesmp", "famous-streamers", "faq", "forums", "gamemodes", "hall-of-fame", "information", "lifesteal", "link-account", "live", "members", "network", "news", "org", "organization", "organizations", "partners", "plugin", "plugins", "posts", "privacy", "privacy-policy", "profile", "punishments", "reset-password", "roxxmc", "rules", "search", "server", "servers", "skywarssmp", "src", "staff", "status", "store", "subscribe", "support", "team", "terms", "tickets", "tos", "unsubscribe", "user", "users", "vote", "yapin", "yapper"] as const;
export const DEFAULT_APPLICATION_PATHS: Record<string, string> = {
  skywarssmp: "/skywarssmp/apply",
  dupeh: "/dupeh/apply",
};
export function applicationPath(type: { slug: string; custom_path?: string | null }) {
  return type.custom_path || DEFAULT_APPLICATION_PATHS[type.slug] || `/apply/${type.slug}`;
}
export function closedApplicationMessage(label: string) {
  return `Applications are closed for ${label}`;
}
export function customApplicationPathError(value: string): string | null {
  if (!value) return null;
  if (value.length > 160 || !/^\/[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/.test(value))
    return "Use a local address such as /recruitment/staff, with lowercase letters, numbers and hyphens only.";
  if ((RESERVED_APPLICATION_SECTIONS as readonly string[]).includes(value.split("/")[1]))
    return "That website section is already reserved. Choose a different first part, such as /recruitment/staff.";
  return null;
}
