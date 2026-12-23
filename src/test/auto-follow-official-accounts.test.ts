import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const OFFICIAL_ACCOUNTS = {
  wardenmc: "4678ff29-72d6-4001-a664-4074f0d34585",
  staff: "96e1e8c0-3029-4d21-aa6c-7915713b8f5e",
  creators: "1717bc70-df07-4151-b2d6-3cba5a0b34ad",
  partners: "ea41d95d-4d7f-4e94-8516-6d6586f8667c",
};

const migration = readFileSync("drizzle/migrations/0043_auto_follow_wardenmc_partners.sql", "utf8");

describe("automatic follows of official accounts", () => {
  it.each(Object.entries(OFFICIAL_ACCOUNTS))("keeps %s as an account everyone follows", (_name, id) => {
    expect(migration).toContain(id);
  });

  it("records the follows for members who joined before the account existed", () => {
    expect(migration).toMatch(/INSERT INTO public\.user_follows \(follower_id, followee_id\)/);
    expect(migration).toContain("ON CONFLICT DO NOTHING");
  });

  it("keeps the follow writer server-side only", () => {
    expect(migration).toContain("SECURITY DEFINER");
    expect(migration).toMatch(/REVOKE EXECUTE ON FUNCTION public\.auto_follow_official_accounts\(\) FROM PUBLIC, anon, authenticated/);
  });
});
