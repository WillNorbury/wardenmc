// Optional second bot used for testing, with its own credentials. It is off
// unless all three secrets are set.
export function getTestBot(): { appId: string; token: string; publicKey: string } | null {
  const appId = Deno.env.get("DISCORD_TEST_APPLICATION_ID")?.trim();
  const token = Deno.env.get("DISCORD_TEST_BOT_TOKEN")?.trim();
  const publicKey = Deno.env.get("DISCORD_TEST_PUBLIC_KEY")?.trim();
  return appId && token && publicKey ? { appId, token, publicKey } : null;
}
