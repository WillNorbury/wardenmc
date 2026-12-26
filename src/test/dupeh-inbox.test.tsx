import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TicketsAdminSection } from "@/pages/Admin";
import { ADMIN_SECTIONS, SECTION_PERMISSIONS, resolveAdminSection } from "@/components/admin/AdminLayout";

const mocks = vi.hoisted(() => ({ writes: vi.fn(), insert: vi.fn(), filters: vi.fn(), rows: [] as any[] }));
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ user: { id: "staff-id", user_metadata: {} } }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  rpc: async () => ({ data: null }),
  from: (table: string) => {
    const filters: Record<string, unknown> = {};
    const result = () => ({ data: table === "support_tickets" ? mocks.rows.filter(row => Object.entries(filters).every(([key, value]) => row[key] === value)) : [], error: null });
    const chain: any = {
      select: () => chain, order: () => chain, in: () => chain,
      eq: (key: string, value: unknown) => { filters[key] = value; mocks.filters(table, key, value); return chain; },
      range: async (start: number) => start ? { data: [], error: null } : result(),
      update: (patch: any) => { mocks.writes(table, patch); return chain; },
      insert: (row: any) => { mocks.insert(table, row); return chain; },
      single: async () => ({ data: { id: "msg", ticket_id: "dupeh-id", author_id: "staff-id", is_staff: true, body: "Please retry", created_at: "2026-12-26" }, error: null }),
      then: (callback: any) => Promise.resolve(result()).then(callback),
    };
    return chain;
  },
} }));

describe("DupeH Support inbox", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const base = { user_id: "member", body: "I need help connecting", status: "open", priority: "normal", created_at: "2026-12-26", updated_at: "2026-12-26", admin_last_viewed_at: null };
    mocks.rows = [{ ...base, id: "dupeh-id", subject: "Connection help", network: "dupeh" }, { ...base, id: "general-id", subject: "General account help", network: null }];
  });
  it("registers a dedicated inbox with existing ticket permissions", () => {
    expect(ADMIN_SECTIONS).toContain("dupeh-support");
    expect(resolveAdminSection("dupeh-support")).toBe("dupeh-support");
    expect(SECTION_PERMISSIONS["dupeh-support"]).toBe("tickets.view_all");
  });
  it("shows only tagged DupeH tickets even without DupeH in the subject", async () => {
    render(<TicketsAdminSection network="dupeh" />);
    await screen.findByText("Connection help");
    expect(screen.queryByText("General account help")).not.toBeInTheDocument();
    expect(mocks.filters).toHaveBeenCalledWith("support_tickets", "network", "dupeh");
  });
  it("keeps both kinds in the shared inbox", async () => {
    render(<TicketsAdminSection />);
    await screen.findByText("Connection help");
    expect(screen.getByText("General account help")).toBeInTheDocument();
  });
  it("uses the existing close action for the selected DupeH ticket", async () => {
    render(<TicketsAdminSection network="dupeh" />);
    fireEvent.click(await screen.findByText("Connection help"));
    fireEvent.click(await screen.findByRole("button", { name: /^Close ticket$/ }));
    await waitFor(() => expect(mocks.writes).toHaveBeenCalledWith("support_tickets", { status: "closed" }));
    expect(mocks.filters).toHaveBeenCalledWith("support_tickets", "id", "dupeh-id");
  });
  it("writes staff replies to the existing ticket conversation", async () => {
    render(<TicketsAdminSection network="dupeh" />);
    fireEvent.click(await screen.findByText("Connection help"));
    fireEvent.change(await screen.findByPlaceholderText("Reply to the user…"), { target: { value: "Please retry" } });
    fireEvent.click(screen.getByRole("button", { name: /^Send reply$/ }));
    await waitFor(() => expect(mocks.insert).toHaveBeenCalledWith("support_ticket_messages", { ticket_id: "dupeh-id", author_id: "staff-id", is_staff: true, body: "Please retry" }));
  });
});