import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const APP = readFileSync("src/App.tsx", "utf8");
const APPLY = readFileSync("src/pages/Apply.tsx", "utf8");
const SITEMAP = readFileSync("scripts/generate-sitemap.ts", "utf8");

describe("DupeH application route", () => {
  it("uses the custom address for the canonical link and post-sign-in return", () => {
    expect(APPLY).toContain("const formPath = applicationPath ?? `/apply/${slug}`;");
    expect(APPLY).toContain("path={formPath}");
    expect(APPLY).toContain("encodeURIComponent(formPath)");
  });

  it("serves the DupeH application at /dupeh/apply", () => {
    expect(APP).toContain('<Route path="/dupeh/apply" element={<DupeHApply />} />');
    expect(APPLY).toContain('dupeh: "/dupeh/apply"');
    expect(SITEMAP).toContain('{ path: "/dupeh/apply", changefreq: "monthly", priority: "0.6" }');
  });
});
