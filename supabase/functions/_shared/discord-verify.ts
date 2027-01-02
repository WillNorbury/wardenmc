// Per-server /verify: settings validation and the command itself. No remote
// imports, so every rule and reply is testable without Discord or a database.

export type VerifySettings = { enabled: boolean; role_id: string | null };

export const DEFAULT_VERIFY_SETTINGS: VerifySettings = { enabled: false, role_id: null };

export const verifyRegistration = {
  name: "verify",
  description: "Verify yourself to get access to this server",
  type: 1,
  dm_permission: false,
};

const isSnowflake = (v: unknown): v is string => typeof v === "string" && /^\d{5,25}$/.test(v);

export function sanitizeVerifySettings(input: unknown): VerifySettings {
  const raw = input && typeof input === "object" ? input as Record<string, unknown> : {};
  return {
    enabled: raw.enabled === true,
    role_id: isSnowflake(raw.role_id) ? raw.role_id : null,
  };
}

/** Strict check for dashboard writes: bad input is rejected, never silently replaced. */
export function parseVerifySettings(
  input: unknown,
): { ok: true; settings: VerifySettings } | { ok: false; error: string } {
  const raw = input && typeof input === "object" ? input as Record<string, unknown> : null;
  if (!raw || typeof raw.enabled !== "boolean") return { ok: false, error: "enabled must be true or false." };
  const roleId = isSnowflake(raw.role_id) ? raw.role_id : null;
  if (raw.role_id != null && !roleId) return { ok: false, error: "role_id must be a Discord role ID or null." };
  if (raw.enabled && !roleId) return { ok: false, error: "Choose a role before enabling verification." };
  return { ok: true, settings: { enabled: raw.enabled, role_id: roleId } };
}

// Anyone in the server can run /verify, so a role carrying staff powers would
// let every member take them. Bits: Kick 1, Ban 2, Administrator 3, Manage
// Channels 4, Manage Server 5, View Audit Log 7, Manage Messages 13, voice
// Mute/Deafen/Move 22-24, Manage Nicknames/Roles/Webhooks/Expressions 27-30,
// Manage Events 33, Manage Threads 34, Timeout Members 40.
const STAFF_PERMISSIONS = [1, 2, 3, 4, 5, 7, 13, 22, 23, 24, 27, 28, 29, 30, 33, 34, 40]
  .reduce((bits, bit) => bits | (1n << BigInt(bit)), 0n);

/** Why this role cannot be the verification role, or null when it can. */
export function verifyRoleProblem(
  roleId: string,
  guildId: string,
  roles: { id: string; managed?: boolean; permissions?: string }[],
): string | null {
  if (roleId === guildId) return "@everyone cannot be the verification role.";
  const role = roles.find((r) => r.id === roleId);
  if (!role) return "That role does not exist in this server.";
  if (role.managed) return "That role belongs to a bot or integration and cannot be given to members.";
  if ((BigInt(role.permissions ?? "0") & STAFF_PERMISSIONS) !== 0n) {
    return "That role has staff permissions. Choose a role without moderation or management permissions.";
  }
  return null;
}

/** Which bot sent a signed interaction, judged only by the public key that verifies it. */
export function identifyBot(
  signedBy: (publicKey: string) => boolean,
  mainKey: string,
  testKey: string | null,
): "main" | "test" | null {
  if (mainKey && signedBy(mainKey)) return "main";
  if (testKey && signedBy(testKey)) return "test";
  return null;
}

export type VerifyReplyKey =
  | "verify_not_setup"
  | "verify_done"
  | "verify_already"
  | "verify_refused"
  | "verify_failed";

type VerifyInteraction = {
  guild_id?: string;
  member?: { user?: { id?: string }; roles?: string[] };
};

export type VerifyDependencies = {
  /** Returns the saved settings (or null); throws when they cannot be read. */
  load: (guildId: string) => Promise<unknown>;
  addRole: (guildId: string, userId: string, roleId: string) => Promise<Response>;
  text: (key: VerifyReplyKey) => string;
};

const privateReply = (content: string) =>
  new Response(JSON.stringify({ type: 4, data: { content, flags: 64, allowed_mentions: { parse: [] } } }), {
    headers: { "Content-Type": "application/json" },
  });

/** Call only after the Discord signature has been checked. Every reply is private. */
export async function runVerifyCommand(body: VerifyInteraction, deps: VerifyDependencies): Promise<Response> {
  const guildId = body.guild_id, userId = body.member?.user?.id;
  if (!isSnowflake(guildId) || !isSnowflake(userId)) return privateReply(deps.text("verify_not_setup"));
  try {
    const settings = sanitizeVerifySettings(await deps.load(guildId));
    if (!settings.enabled || !settings.role_id || settings.role_id === guildId) {
      return privateReply(deps.text("verify_not_setup"));
    }
    if (body.member?.roles?.includes(settings.role_id)) return privateReply(deps.text("verify_already"));

    const res = await deps.addRole(guildId, userId, settings.role_id);
    await res.text();
    if (res.ok) return privateReply(deps.text("verify_done"));
    // 403: missing Manage Roles or role too high. 404: the role was deleted.
    return privateReply(deps.text(res.status === 403 || res.status === 404 ? "verify_refused" : "verify_failed"));
  } catch {
    return privateReply(deps.text("verify_failed"));
  }
}
