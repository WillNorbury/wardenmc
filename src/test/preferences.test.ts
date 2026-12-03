import { beforeEach, describe, expect, it } from "vitest";
import { bootstrapTheme, DEFAULT_PREFS, discardAppearancePreview, normalizeCustomPointer, previewAppearance, readSavedAppearance, readSavedCustomPointer, readSavedCustomTheme, saveAppearance } from "@/lib/preferences";
import { DEFAULT_CUSTOM_THEME, normalizeCustomTheme, readableForeground } from "@/lib/theme-colors";

describe("profile theme saving", () => {
  beforeEach(() => { localStorage.clear(); bootstrapTheme(); });

  it("previews a PNG pointer without persisting it and restores the default on exit", () => {
    previewAppearance("dark", "default", DEFAULT_CUSTOM_THEME, true, "blob:local-png-preview");
    expect(document.documentElement.dataset.pointerImage).toBe("blob:local-png-preview");
    expect(localStorage.getItem("zy-pointer-image")).toBeNull();
    discardAppearancePreview();
    expect(document.documentElement.dataset.pointerImage).toBe("");
  });

  it("restores the saved PNG after reload and resets it for the next account", () => {
    const image = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/plugin-screenshots/account-id/pointer-test.png`;
    saveAppearance("dark", "default", DEFAULT_CUSTOM_THEME, true, image);
    bootstrapTheme();
    expect(document.documentElement.dataset.pointerImage).toBe(image);
    previewAppearance("dark", "default", DEFAULT_CUSTOM_THEME, true, "blob:other-png");
    discardAppearancePreview();
    expect(document.documentElement.dataset.pointerImage).toBe(image);
    saveAppearance("dark", "default");
    expect(document.documentElement.dataset.pointerImage).toBe("");
  });

  it("keeps the custom pointer enabled for accounts without a saved choice", () => {
    expect(DEFAULT_PREFS.custom_pointer).toBe(true);
    expect(normalizeCustomPointer(undefined)).toBe(true);
    expect(normalizeCustomPointer(false)).toBe(false);
  });

  it("saves the disabled pointer and restores it after reload", () => {
    saveAppearance("dark", "default", DEFAULT_CUSTOM_THEME, false);
    bootstrapTheme();
    expect(readSavedCustomPointer()).toBe(false);
    expect(document.documentElement.dataset.customPointer).toBe("false");
  });

  it("does not save an unsaved pointer change", () => {
    saveAppearance("dark", "default", DEFAULT_CUSTOM_THEME, true);
    previewAppearance("dark", "default", DEFAULT_CUSTOM_THEME, false);
    expect(document.documentElement.dataset.customPointer).toBe("false");
    expect(readSavedCustomPointer()).toBe(true);
    discardAppearancePreview();
    expect(document.documentElement.dataset.customPointer).toBe("true");
  });

  it("restores the next account's pointer choice instead of leaking a disabled setting", () => {
    saveAppearance("dark", "default", DEFAULT_CUSTOM_THEME, false);
    saveAppearance("dark", "default");
    expect(readSavedCustomPointer()).toBe(true);
    expect(document.documentElement.dataset.customPointer).toBe("true");
  });

  it("saves user-created colors and restores them after an unsaved edit", () => {
    const custom = { ...DEFAULT_CUSTOM_THEME, primary: "#ffbb22", sidebar: "#123456" };
    saveAppearance("dark", "custom", custom);
    previewAppearance("dark", "custom", { ...custom, primary: "#ffffff" });
    bootstrapTheme();
    expect(document.documentElement.dataset.palette).toBe("custom");
    expect(JSON.parse(localStorage.getItem("zy-custom-theme") ?? "{}")).toEqual(custom);
    expect(readSavedCustomTheme().primary).toBe("#ffbb22");
  });

  it("rejects invalid color values", () => {
    expect(normalizeCustomTheme({ primary: "url(https://example.com)" }).primary).toBe(DEFAULT_CUSTOM_THEME.primary);
  });

  it("chooses readable text on light and dark custom colors", () => {
    expect(readableForeground("#ffffff")).toBe("0 0% 0%");
    expect(readableForeground("#000000")).toBe("0 0% 100%");
  });

  it("does not persist an unsaved custom theme and restores the default on exit", () => {
    previewAppearance("light", "rose");
    expect(document.documentElement.dataset.palette).toBe("rose");
    expect(readSavedAppearance()).toEqual({ theme: "dark", palette: "default" });
    discardAppearancePreview();
    expect(document.documentElement.dataset.palette).toBe("default");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("keeps an explicitly saved custom theme after reload", () => {
    previewAppearance("light", "ocean");
    saveAppearance("light", "ocean");
    bootstrapTheme();
    expect(readSavedAppearance()).toEqual({ theme: "light", palette: "ocean" });
    expect(document.documentElement.dataset.palette).toBe("ocean");
  });

  it("restores an existing saved theme instead of an unsaved replacement", () => {
    saveAppearance("dark", "forest");
    previewAppearance("light", "ember");
    bootstrapTheme();
    expect(document.documentElement.dataset.palette).toBe("forest");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});