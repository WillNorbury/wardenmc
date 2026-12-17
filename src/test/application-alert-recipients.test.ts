import { describe, expect, it } from "vitest";
import {
  APPLICATION_ALERT_EMAIL_ACCOUNT_IDS,
  applicationAlertRecipients,
  SKYWARSSMP_APPLICATION_ALERT_DISCORD_ID,
} from "../../supabase/functions/_shared/application-alert-recipients.ts";

describe("application alert recipients", () => {
  it("adds skywars869 for SkywarsSMP applications even when no staff Discord accounts are linked", () => {
    expect(applicationAlertRecipients("skywarssmp", [])).toEqual([
      {
        id: "discord:1384337259108630598",
        discord_id: "1384337259108630598",
      },
    ]);
    expect(SKYWARSSMP_APPLICATION_ALERT_DISCORD_ID).toBe("1384337259108630598");
  });

  it("does not add the SkywarsSMP recipient to other application types", () => {
    expect(applicationAlertRecipients("staff", [])).toEqual([]);
    expect(applicationAlertRecipients("builder", [])).toEqual([]);
  });

  it("DMs DupeH applications to both named Discord accounts, once each", () => {
    const linked = [{ id: "will", discord_id: "1222382483190845480" }];
    expect(applicationAlertRecipients("dupeh", linked).map((r) => r.discord_id)).toEqual([
      "1222382483190845480",
      "1384337259108630598",
    ]);
  });

  it("emails DupeH applications to WillNorbury and skywars869", () => {
    expect(APPLICATION_ALERT_EMAIL_ACCOUNT_IDS.dupeh).toEqual([
      "a9ff5e2f-cad4-4805-9acd-095065d18179",
      "4f65e079-e955-4cf4-b4ad-d117dc6f1b7e",
    ]);
    expect(APPLICATION_ALERT_EMAIL_ACCOUNT_IDS.staff).toBeUndefined();
  });

  it("keeps existing staff recipients and prevents duplicate Discord DMs", () => {
    const staff = [
      { id: "staff-1", discord_id: "111111111111111111" },
      { id: "skywars869-account", discord_id: SKYWARSSMP_APPLICATION_ALERT_DISCORD_ID },
    ];

    expect(applicationAlertRecipients("skywarssmp", staff)).toEqual(staff);
  });
});
