// Outage webhooks post Discord-shaped messages, so they may only target
// Discord's own webhook endpoint. This keeps the site from being pointed at
// internal or unrelated servers.
const DISCORD_WEBHOOK_HOSTS = new Set([
  "discord.com",
  "discordapp.com",
  "ptb.discord.com",
  "canary.discord.com",
]);

export function isDiscordWebhookUrl(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  try {
    const url = new URL(raw.trim());
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      (url.port === "" || url.port === "443") &&
      DISCORD_WEBHOOK_HOSTS.has(url.hostname.toLowerCase()) &&
      /^\/api\/(v\d+\/)?webhooks\/\d+\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)
    );
  } catch {
    return false;
  }
}
