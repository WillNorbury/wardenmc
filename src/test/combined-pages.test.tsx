import { describe, expect, it, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
vi.mock("../pages/Support", () => ({ default: () => <div data-testid="content-Support" /> }));
vi.mock("../pages/Faq", () => ({ default: () => <div data-testid="content-Faq" /> }));
vi.mock("../pages/Rules", () => ({ default: () => <div data-testid="content-Rules" /> }));
vi.mock("../pages/Terms", () => ({ default: () => <div data-testid="content-Terms" /> }));
vi.mock("../pages/Privacy", () => ({ default: () => <div data-testid="content-Privacy" /> }));
vi.mock("../pages/Status", () => ({ default: () => <div data-testid="content-Status" /> }));
vi.mock("../pages/Connect", () => ({ default: () => <div data-testid="content-Connect" /> }));
vi.mock("../pages/GameModes", () => ({ default: () => <div data-testid="content-GameModes" /> }));
vi.mock("../pages/SkywarsSMP", () => ({ default: () => <div data-testid="content-SkywarsSMP" /> }));
vi.mock("../pages/Gamemode", () => ({ default: () => <div data-testid="content-Gamemode" /> }));
vi.mock("../pages/Servers", () => ({ default: () => <div data-testid="content-Servers" /> }));
vi.mock("../pages/Staff", () => ({ default: () => <div data-testid="content-Staff" /> }));
vi.mock("../pages/Apply", () => ({ default: () => <div data-testid="content-Apply" /> }));
vi.mock("../pages/ApplicationStatus", () => ({ default: () => <div data-testid="content-ApplicationStatus" /> }));
vi.mock("../pages/Dashboard", () => ({ default: () => <div data-testid="content-Dashboard" /> }));
vi.mock("../pages/Profile", () => ({ default: () => <div data-testid="content-Profile" /> }));
vi.mock("../pages/Store", () => ({ default: () => <div data-testid="content-Store" /> }));
vi.mock("../pages/Cart", () => ({ default: () => <div data-testid="content-Cart" /> }));
vi.mock("../pages/Checkout", () => ({ default: () => <div data-testid="content-Checkout" /> }));
import CombinedPage, { combinedPageUrl } from "@/pages/CombinedPage";

describe("combined pages", () => {
  it("preserves an old support ticket link and anchor", () => {
    expect(combinedPageUrl("information", "support", "?ticket=saved-ticket", "#conversation"))
      .toBe("/information?ticket=saved-ticket&view=support#conversation");
  });
  it("replaces a stale view without dropping other parameters", () => {
    expect(combinedPageUrl("account", "cart", "?view=profile&ref=order"))
      .toBe("/account?view=cart&ref=order");
  });
  for (const [view, content] of [["terms", "Terms"], ["privacy", "Privacy"], ["faq", "Faq"], ["rules", "Rules"], ["status", "Status"], ["support", "Support"]]) {
    it(`shows only the selected full ${view} content`, () => {
      render(<MemoryRouter initialEntries={[`/information?view=${view}`]}><CombinedPage group="information" /></MemoryRouter>);
      expect(screen.getByTestId(`content-${content}`)).toBeInTheDocument();
      expect(screen.getAllByTestId(/^content-/)).toHaveLength(1);
      cleanup();
    });
  }
  it("keeps an unknown information view on the support page", () => {
    render(<MemoryRouter initialEntries={["/information?view=missing"]}><CombinedPage group="information" /></MemoryRouter>);
    expect(screen.getByTestId("content-Support")).toBeInTheDocument();
    cleanup();
  });
});
