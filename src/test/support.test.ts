import { describe, expect, it } from "vitest";
import { supportQuestionSchema, supportReplySchema, supportTicketPath } from "../lib/support";

describe("support validation", () => {
  const valid = { subject: "Connection help", category: "Server help", body: "I cannot connect." };
  it("tags DupeH independently of the subject", () => {
    expect(supportQuestionSchema.parse({ ...valid, network: "dupeh" }).network).toBe("dupeh");
  });
  it("rejects unknown support networks", () => {
    expect(supportQuestionSchema.safeParse({ ...valid, network: "other" }).success).toBe(false);
  });
  it("keeps normal support untagged", () => {
    expect(supportQuestionSchema.parse(valid).network).toBeUndefined();
  });
  it("links DupeH replies to their private conversation", () => {
    expect(supportTicketPath({ id: "abc", network: "dupeh" })).toBe("/dupeh/support?ticket=abc");
    expect(supportTicketPath({ id: "abc", network: null })).toBe("/support?ticket=abc");
  });
  it("rejects whitespace-only questions", () => {
    expect(supportQuestionSchema.safeParse({ ...valid, body: "   " }).success).toBe(false);
  });
  it("requires at least 5 characters for a question", () => {
    expect(supportQuestionSchema.safeParse({ ...valid, body: "help" }).success).toBe(false);
    expect(supportQuestionSchema.safeParse({ ...valid, body: "help!" }).success).toBe(true);
  });
  it("limits questions to 4000 characters", () => {
    expect(supportQuestionSchema.safeParse({ ...valid, body: "a".repeat(4000) }).success).toBe(true);
    expect(supportQuestionSchema.safeParse({ ...valid, body: "a".repeat(4001) }).success).toBe(false);
  });
  it("rejects unsupported topics", () => {
    expect(supportQuestionSchema.safeParse({ ...valid, category: "unauthorized" }).success).toBe(false);
  });
  it("rejects empty replies", () => {
    expect(supportReplySchema.safeParse("  ").success).toBe(false);
  });
  it("limits replies to 4000 characters", () => {
    expect(supportReplySchema.safeParse("a".repeat(4000)).success).toBe(true);
    expect(supportReplySchema.safeParse("a".repeat(4001)).success).toBe(false);
  });
});
