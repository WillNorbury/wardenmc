import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizePointerImage, preparePointerImage } from "@/lib/pointer-image";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
describe("PNG pointer uploads", () => {
  it("rejects non-PNG files", async () => {
    await expect(preparePointerImage(new File(["image"], "image.svg", { type: "image/svg+xml" }))).rejects.toThrow("Choose a PNG");
  });
  it("rejects a renamed non-PNG image", async () => {
    const file = new File(["not a png"], "image.png", { type: "image/png" });
    vi.spyOn(file, "slice").mockReturnValue({ arrayBuffer: async () => new Uint8Array(8).buffer } as Blob);
    await expect(preparePointerImage(file)).rejects.toThrow("not a valid PNG");
  });
  it("prepares a valid PNG at 64 pixels while preserving its proportions", async () => {
    const file = new File(["png"], "image.png", { type: "image/png" });
    vi.spyOn(file, "slice").mockReturnValue({ arrayBuffer: async () => new Uint8Array([137,80,78,71,13,10,26,10]).buffer } as Blob);
    const close = vi.fn(), drawImage = vi.fn();
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ width: 128, height: 64, close }));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(callback => callback(new Blob(["png"], { type: "image/png" })));
    const result = await preparePointerImage(file);
    expect(result.type).toBe("image/png");
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 16, 64, 32);
    expect(close).toHaveBeenCalled();
  });
  it("rejects external images and temporary previews as saved images", () => {
    expect(normalizePointerImage("https://example.com/pointer.png")).toBe("");
    expect(normalizePointerImage("blob:preview")).toBe("");
    expect(normalizePointerImage("javascript:alert(1)")).toBe("");
  });
});