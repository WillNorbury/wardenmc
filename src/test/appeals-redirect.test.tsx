import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AppealsRedirect from "@/components/site/AppealsRedirect";

describe("ban appeals", () => {
  it("sends visitors to appeals.warden.rip", () => {
    const replace = vi.fn();
    vi.stubGlobal("location", { ...window.location, replace });
    render(<AppealsRedirect />);
    expect(replace).toHaveBeenCalledWith("https://appeals.warden.rip");
    expect(screen.getByRole("link")).toHaveAttribute("href", "https://appeals.warden.rip");
    vi.unstubAllGlobals();
  });

  it("covers both old appeal addresses", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).toContain('path="/ban-appeals" element={<AppealsRedirect />}');
    expect(app).toContain('path="/appeal" element={<AppealsRedirect />}');
  });
});
