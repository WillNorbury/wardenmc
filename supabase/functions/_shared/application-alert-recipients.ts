
/** Discord accounts that get a DM for every DupeH staff or media application. */
export const DUPEH_APPLICATION_ALERT_DISCORD_IDS = ["1384337259108630598", "1222382483190845480"];

/**
 * Site accounts (WillNorbury, skywars869) that also get the staff email for
 * each application type. Addresses are read from the accounts at send time.
 */
const DUPEH_APPLICATION_ALERT_EMAIL_ACCOUNT_IDS = ["a9ff5e2f-cad4-4805-9acd-095065d18179", "4f65e079-e955-4cf4-b4ad-d117dc6f1b7e"];

export const APPLICATION_ALERT_EMAIL_ACCOUNT_IDS: Record<string, string[]> = {
  dupeh: DUPEH_APPLICATION_ALERT_EMAIL_ACCOUNT_IDS,
  "dupeh-media": DUPEH_APPLICATION_ALERT_EMAIL_ACCOUNT_IDS,
};

const EXTRA_DISCORD_IDS: Record<string, string[]> = {
  dupeh: DUPEH_APPLICATION_ALERT_DISCORD_IDS,
  "dupeh-media": DUPEH_APPLICATION_ALERT_DISCORD_IDS,
};

export type ApplicationAlertRecipient = {
  id: string;
  discord_id: string;
};

/** Add application-specific recipients without DMing a linked staff member twice. */
export function applicationAlertRecipients(
  applicationType: string,
  staffRecipients: ApplicationAlertRecipient[],
): ApplicationAlertRecipient[] {
  const additional = (EXTRA_DISCORD_IDS[applicationType] ?? []).map((discord_id) => ({
    id: `discord:${discord_id}`,
    discord_id,
  }));

  const recipients = new Map<string, ApplicationAlertRecipient>();
  for (const recipient of [...staffRecipients, ...additional]) {
    if (!recipients.has(recipient.discord_id)) recipients.set(recipient.discord_id, recipient);
  }
  return Array.from(recipients.values());
}
