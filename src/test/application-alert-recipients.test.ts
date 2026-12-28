import { describe, expect, it } from "vitest";
import {
  APPLICATION_ALERT_EMAIL_ACCOUNT_IDS,
  applicationAlertRecipients,
} from "../../supabase/functions/_shared/application-alert-recipients.ts";

describe("application alert recipients", () => {
  it("adds no extra Discord recipients to other application types", () => {
    expect(applicationAlertRecipients("staff", [])).toEqual([]);
    expect(applicationAlertRecipients("builder", [])).toEqual([]);
  });

  it.each(["dupeh", "dupeh-media"])("DMs %s applications to both named Discord accounts, once each", (applicationType) => {
    const linked = [{ id: "will", discord_id: "1222382483190845480" }];
    expect(applicationAlertRecipients(applicationType, linked).map((r) => r.discord_id)).toEqual([
      "1222382483190845480",
      "1384337259108630598",
    ]);
  });

  it.each(["dupeh", "dupeh-media"])("emails %s applications to WillNorbury and skywars869", (applicationType) => {
    expect(APPLICATION_ALERT_EMAIL_ACCOUNT_IDS[applicationType]).toEqual([
      "a9ff5e2f-cad4-4805-9acd-095065d18179",
      "4f65e079-e955-4cf4-b4ad-d117dc6f1b7e",
    ]);
    expect(APPLICATION_ALERT_EMAIL_ACCOUNT_IDS.staff).toBeUndefined();
  });

  it("keeps existing staff recipients and prevents duplicate Discord DMs", () => {
    const staff = [
      { id: "staff-1", discord_id: "111111111111111111" },
      { id: "skywars869-account", discord_id: "1384337259108630598" },
    ];

    expect(applicationAlertRecipients("dupeh", [...staff, { id: "w", discord_id: "1222382483190845480" }]).slice(0, 2)).toEqual(staff);
  });
});
