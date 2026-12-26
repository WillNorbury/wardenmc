import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChristmasDecorations } from "@/components/site/ChristmasDecorations";

describe("Christmas snow control", () => {
  it("lets visitors hide and restore falling snow", () => {
    render(<ChristmasDecorations />);
    expect(screen.getByTestId("christmas-snow")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Hide snow$/ }));
    expect(screen.queryByTestId("christmas-snow")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Show snow$/ }));
    expect(screen.getByTestId("christmas-snow")).toBeInTheDocument();
  });
});