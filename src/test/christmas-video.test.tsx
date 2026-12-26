import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChristmasVideo } from "@/components/site/ChristmasVideo";

afterEach(() => vi.restoreAllMocks());

describe("Christmas video motion controls", () => {
  it("pauses rather than autoplaying for reduced-motion visitors", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as MediaQueryList);
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    render(<ChristmasVideo src="/christmas-test.mp4" />);
    expect(pause).toHaveBeenCalledOnce();
    expect(play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Play Christmas video" }));
    expect(play).toHaveBeenCalledOnce();
  });
});