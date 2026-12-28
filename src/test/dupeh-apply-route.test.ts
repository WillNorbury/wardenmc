import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const APP = readFileSync("src/App.tsx", "utf8");
const APPLY = readFileSync("src/pages/Apply.tsx", "utf8");
const PATHS = readFileSync("src/lib/application-paths.ts", "utf8");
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

  it("serves the DupeH Media application at /dupeh/media", () => {
    expect(APP).toContain('<Route path="/dupeh/media" element={<Apply fixedSlug="dupeh-media" applicationPath="/dupeh/media" />} />');
    expect(PATHS).toContain('"dupeh-media": "/dupeh/media"');
    expect(SITEMAP).toContain('{ path: "/dupeh/media", changefreq: "monthly", priority: "0.6" }');
  });
});
