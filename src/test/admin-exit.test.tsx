import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AdminLayout } from "@/components/admin/AdminLayout";

const signOut = vi.fn();
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ user: { email: "staff@example.test" }, signOut }) }));
vi.mock("@/components/site/ThemeToggle", () => ({ ThemeToggle: () => null }));
vi.mock("@/components/admin/LiveClock", () => ({ LiveClock: () => null }));

describe("Leaving Admin", () => {
  it("returns to the website without signing out or reopening the app", () => {
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route path="/admin" element={<AdminLayout current="dashboard" onNavigate={() => {}} title="Dashboard">Admin content</AdminLayout>} />
          <Route path="/" element={<h1>Website home</h1>} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getAllByRole("link", { name: "Back to website" })[0]);
    expect(screen.getByRole("heading", { name: "Website home" })).toBeInTheDocument();
    expect(signOut).not.toHaveBeenCalled();
  });
});