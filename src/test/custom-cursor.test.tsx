import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { CustomCursor } from "@/components/site/CustomCursor";
import { DEFAULT_CUSTOM_THEME } from "@/lib/theme-colors";
import { saveAppearance } from "@/lib/preferences";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("custom pointer account setting", () => {
  it("immediately restores the native pointer when disabled and permits re-enabling", () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    saveAppearance("dark", "default", DEFAULT_CUSTOM_THEME, true);
    render(<CustomCursor />);
    const move = () => {
      const event = new Event("pointermove", { bubbles: true });
      Object.assign(event, { pointerType: "mouse", clientX: 100, clientY: 100 });
      fireEvent(document.body, event);
    };
    move();
    expect(document.documentElement.classList.contains("warden-cursor-active")).toBe(true);
    saveAppearance("dark", "default", DEFAULT_CUSTOM_THEME, false);
    expect(document.documentElement.classList.contains("warden-cursor-active")).toBe(false);
    move();
    expect(document.documentElement.classList.contains("warden-cursor-active")).toBe(false);
    saveAppearance("dark", "default", DEFAULT_CUSTOM_THEME, true);
    move();
    expect(document.documentElement.classList.contains("warden-cursor-active")).toBe(true);
  });
});