import { afterEach, describe, expect, it, vi } from "vitest";
import { openPluginDownload } from "@/lib/plugin-files";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("openPluginDownload", () => {
  it("saves an uploaded version under its original jar filename", () => {
    let downloadedName = "";
    let downloadedHref = "";
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloadedName = this.download;
      downloadedHref = this.href;
    });
    const open = vi.spyOn(window, "open").mockImplementation(() => null);

    openPluginDownload("blob:http://localhost/authorized-file", "Skywars-1.2.3.jar");

    expect(document.querySelector("a")).toBeNull();
    expect(click).toHaveBeenCalledOnce();
    expect(downloadedName).toBe("Skywars-1.2.3.jar");
    expect(downloadedHref).toBe("blob:http://localhost/authorized-file");
    expect(open).not.toHaveBeenCalled();
  });

  it("opens external download links only after confirmation, without renaming them", () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const open = vi.spyOn(window, "open").mockImplementation(() => null);

    openPluginDownload("https://modrinth.com/plugin/example", "Example.jar");

    expect(open).toHaveBeenCalledWith("https://modrinth.com/plugin/example", "_blank", "noopener,noreferrer");
    expect(click).not.toHaveBeenCalled();
  });
});

describe("openExternalPluginLink", () => {
  it("does not open an outside link unless the visitor confirms", async () => {
    const { openExternalPluginLink } = await import("@/lib/plugin-files");
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    expect(openExternalPluginLink("https://evil.example/x.jar", () => false)).toBe(false);
    expect(open).not.toHaveBeenCalled();
    expect(openExternalPluginLink("https://good.example/x.jar", () => true)).toBe(true);
    expect(open).toHaveBeenCalledTimes(1);
  });
  it("rejects non-web links", async () => {
    const { openExternalPluginLink } = await import("@/lib/plugin-files");
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    expect(openExternalPluginLink("javascript:alert(1)", () => true)).toBe(false);
    expect(open).not.toHaveBeenCalled();
  });
});
