import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// The top bar was retired: the side menu is the only site navigation, and its
// footer holds the account, language and cart controls.
const SEARCH_DIRS = ["src/pages", "src/components", "src/lib"];

function filesIn(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return filesIn(full);
    return /\.(tsx|ts)$/.test(full) ? [full] : [];
  });
}

const read = (p: string) => readFileSync(p, "utf8");

describe("retired top bar", () => {
  it("no page or component renders or imports the top bar", () => {
    const offenders: string[] = [];
    for (const dir of SEARCH_DIRS) {
      for (const file of filesIn(dir)) {
        const src = read(file);
        if (src.includes("<Navbar") || src.includes("components/site/Navbar")) offenders.push(file);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("the top bar component file is gone", () => {
    expect(existsSync("src/components/site/Navbar.tsx")).toBe(false);
  });

  it("the side menu footer carries the account, language and cart controls", () => {
    expect(read("src/components/site/AppSidebar.tsx")).toContain("<AccountControls");
    const controls = read("src/components/site/AccountControls.tsx");
    for (const label of ["Sign out", "Switch account", "Add account", "Cart", "LanguageSwitcher"]) {
      expect(controls).toContain(label);
    }
  });

  it("the shell still opens the menu on phones", () => {
    const shell = read("src/App.tsx");
    expect(shell).toContain('aria-label="Open menu"');
    expect(shell).toContain("md:hidden");
  });
});
