import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ update: vi.fn(), eq: vi.fn(), select: vi.fn(), single: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ update: mocks.update }) },
}));
import { canManageMemberVerification, saveAdminMemberProfile } from "@/lib/member-verification";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.update.mockReturnValue({ eq: mocks.eq });
  mocks.eq.mockReturnValue({ select: mocks.select });
  mocks.select.mockReturnValue({ single: mocks.single });
});

describe("Admin member verification", () => {
  it("offers manual verification only to existing owners and admins", () => {
    expect(canManageMemberVerification(["admin"])).toBe(true);
    expect(canManageMemberVerification(["owner"])).toBe(true);
    expect(canManageMemberVerification(["user", "media", "star"])).toBe(false);
  });
  it.each([true, false])("saves and reads back verification set to %s", async (verified) => {
    mocks.single.mockResolvedValue({ data: { id: "member", verified }, error: null });
    await saveAdminMemberProfile("member", { display_name: "Business", mc_username: "", verified }, true);
    expect(mocks.update).toHaveBeenCalledWith({ display_name: "Business", mc_username: null, verified });
    expect(mocks.eq).toHaveBeenCalledWith("id", "member");
  });
  it("does not write verification from editors without verification access", async () => {
    mocks.single.mockResolvedValue({ data: { id: "member", verified: false }, error: null });
    await saveAdminMemberProfile("member", { display_name: "Business", mc_username: "", verified: true }, false);
    expect(mocks.update).toHaveBeenCalledWith({ display_name: "Business", mc_username: null });
  });
  it("does not report success when the protected field rejects the change", async () => {
    mocks.single.mockResolvedValue({ data: { id: "member", verified: false }, error: null });
    await expect(saveAdminMemberProfile("member", { display_name: "Business", mc_username: "", verified: true }, true)).rejects.toThrow("Verification was not saved");
  });
});