import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AdminLayout } from "@/components/admin/AdminLayout";

const signOut = vi.fn();
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ user: { email: "staff@example.test" }, signOut }) }));
vi.mock("@/components/site/ThemeToggle", () => ({ ThemeToggle: () => null }));
vi.mock("@/components/admin/LiveClock", () => ({ LiveClock: () => null }));

describe("Leaving Admin", () => {
  it("keeps useful tools but removes disconnected editors from the menu", () => {
    render(
      <MemoryRouter>
        <AdminLayout current="dashboard" onNavigate={() => {}} title="Dashboard" isOwner>Admin content</AdminLayout>
      </MemoryRouter>,
    );
    const menu = screen.getByRole("navigation");
    for (const label of ["Vote Links", "Player Tiers", "Seasons", "Events", "Site Pages", "Features"]) {
      expect(within(menu).queryByRole("button", { name: label })).not.toBeInTheDocument();
    }
    for (const label of ["Membership Tiers", "Support Tickets", "Order Inbox", "Send Email", "Site database"]) {
      expect(within(menu).getByRole("button", { name: label })).toBeInTheDocument();
    }
  });

  it("returns to the website without signing out or reopening the app", () => {
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route path="/admin" element={<AdminLayout current="dashboard" onNavigate={() => {}} title="Dashboard">Admin content</AdminLayout>} />
          <Route path="/" element={<h1>Website home</h1>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole("dialog", { name: "Admin panel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open admin menu" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "Close admin panel" }));
    expect(screen.getByRole("heading", { name: "Website home" })).toBeInTheDocument();
    expect(signOut).not.toHaveBeenCalled();
  });
});