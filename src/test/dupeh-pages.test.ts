import { describe, expect, it } from "vitest";
import { dupeHSections, dupeHSlugError } from "@/lib/dupeh-pages";
import { ADMIN_SECTIONS, SECTION_PERMISSIONS, resolveAdminSection } from "@/components/admin/AdminLayout";

describe("DupeH page addresses", () => {
  it("allows the main page", () => expect(dupeHSlugError("dupeh")).toBeNull());
  it("allows DupeH subpages", () => expect(dupeHSlugError("dupeh/server-rules")).toBeNull());
  it.each(["dupeh/apply", "dupeh/media", "dupeh/support", "dupeh/status"])("preserves the existing %s form", slug => expect(dupeHSlugError(slug)).toContain("already have their own pages"));
  it.each(["admin", "dupeh/../admin", "dupeh/rules/other", "dupeh/Rules", "dupeh/", "dupeh/a?x=1"])("rejects invalid address %s", slug => expect(dupeHSlugError(slug)).not.toBeNull());
  it("registers the DupeH Admin area", () => {
    expect(ADMIN_SECTIONS).toContain("dupeh");
    expect(resolveAdminSection("dupeh")).toBe("dupeh");
    expect(SECTION_PERMISSIONS.dupeh).toBe("content.edit");
  });
  it("handles malformed saved sections safely", () => {
    expect(dupeHSections([null, { id: "a", heading: "Rules", body: ["Be kind"] }, { id: "b", heading: "Bad", body: [42] }])).toEqual([{ id: "a", heading: "Rules", body: ["Be kind"] }]);
  });
});