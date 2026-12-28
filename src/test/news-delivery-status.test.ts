import { describe, expect, it } from "vitest";
import { newsDeliveryOutcome } from "../../supabase/functions/notify-news/delivery";

describe("news delivery outcomes", () => {
  it("stores the provider message ID with a sent delivery", () => {
    expect(newsDeliveryOutcome({ sent: true, messageId: "provider-message-1" })).toEqual({
      status: "sent",
      messageId: "provider-message-1",
    });
  });

  it("records suppressed deliveries instead of leaving them queued", () => {
    expect(newsDeliveryOutcome({ reason: "email_suppressed" })).toEqual({
      status: "suppressed",
      messageId: null,
    });
  });

  it("keeps an unconfirmed delivery queued without inventing a message ID", () => {
    expect(newsDeliveryOutcome({})).toEqual({ status: "queued", messageId: null });
  });
});
