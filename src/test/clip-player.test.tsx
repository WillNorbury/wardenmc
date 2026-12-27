import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ClipPlayer from "@/components/site/ClipPlayer";

beforeEach(() => vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("clip automatic playback", () => {
  it("starts an opened clip without another click", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    render(<ClipPlayer src="/clip.mp4" title="Opened clip" autoPlay />);
    expect(play).toHaveBeenCalledOnce();
    expect(screen.getByLabelText("Opened clip")).toHaveAttribute("autoplay");
  });

  it("does not automatically play a player without the request", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    render(<ClipPlayer src="/clip.mp4" title="Preview" />);
    expect(play).not.toHaveBeenCalled();
  });

  it("starts muted when the browser blocks automatic sound", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play")
      .mockRejectedValueOnce(new DOMException("Sound blocked", "NotAllowedError"))
      .mockResolvedValue();
    render(<ClipPlayer src="/clip.mp4" title="Blocked sound" autoPlay />);
    await waitFor(() => expect(play).toHaveBeenCalledTimes(2));
    expect((screen.getByLabelText("Blocked sound") as HTMLVideoElement).muted).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /^Unmute$/ }));
    expect((screen.getByLabelText("Blocked sound") as HTMLVideoElement).muted).toBe(false);
  });

  it("keeps manual play available when automatic playback fails", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play")
      .mockRejectedValueOnce(new DOMException("Unsupported", "NotSupportedError"))
      .mockResolvedValue();
    render(<ClipPlayer src="/clip.mp4" title="Manual fallback" autoPlay />);
    await waitFor(() => expect(play).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole("button", { name: /^Play video$/ }));
    expect(play).toHaveBeenCalledTimes(2);
  });
});