import { describe, expect, it } from "vitest";
import { ALL_ROLES, STAFF_DIRECTORY_ROLES, isStaffRole } from "@/lib/roles";

describe("requested website staff hierarchy", () => {
  it("provides all screenshot ranks in the requested order for the directory and Admin", () => {
    expect(STAFF_DIRECTORY_ROLES.map((key) => ALL_ROLES.find((role) => role.value === key)?.label)).toEqual([
      "Founder", "Owner", "Director", "Executive", "Manager", "Staff Manager",
      "Community Manager", "Media Manager", "Developer", "Senior Admin", "Admin",
      "Senior Moderator", "Moderator", "Junior Moderator", "Helper", "Trainee",
    ]);
  });

  it("recognizes the added titles as staff, not ordinary member ranks", () => {
    for (const key of ["director", "exec_manager", "staff_manager", "community_manager", "media_manager", "jr_mod"]) {
      expect(isStaffRole(key)).toBe(true);
    }
    expect(isStaffRole("default")).toBe(false);
    expect(isStaffRole("vip")).toBe(false);
  });

  it("keeps existing assignable roles without duplicate options", () => {
    const keys = ALL_ROLES.map((role) => role.value);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of ["star", "management", "discord_manager", "sr_manager", "dev_team", "head_developer", "admins", "mods", "helpers", "sr_helper"]) {
      expect(keys).toContain(key);
    }
  });
});