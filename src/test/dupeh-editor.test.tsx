import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DupeHAdminSection from "@/components/admin/DupeHAdminSection";

const mocks = vi.hoisted(() => ({ rows: [] as any[], insert: vi.fn(), update: vi.fn(), failure: false, success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.error } }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => {
  const chain: any = { select: () => chain, or: () => chain, order: () => chain, limit: () => Promise.resolve({ data: mocks.rows, error: null }), eq: () => chain, single: async () => ({ data: mocks.failure ? null : { id: "page-1" }, error: mocks.failure ? new Error("Page save denied") : null }), insert: (value: any) => { mocks.insert(value); return chain; }, update: (value: any) => { mocks.update(value); return chain; } };
  return chain;
} } }));

function open() { return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><DupeHAdminSection /></MemoryRouter></QueryClientProvider>); }

describe("DupeH page editor", () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.rows = []; mocks.failure = false; });
  it("creates a draft instead of publishing immediately", async () => {
    open();
    await screen.findByText("No custom pages yet. Create /dupeh to start editing your main page.");
    fireEvent.change(screen.getByLabelText("New page address"), { target: { value: "/dupeh/rules" } });
    fireEvent.click(screen.getByRole("button", { name: /^Create DupeH page$/ }));
    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith("Draft page created"));
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ slug: "dupeh/rules", published: false }));
  });
  it("refuses to overwrite Support", async () => {
    open(); await screen.findByText("No custom pages yet. Create /dupeh to start editing your main page.");
    fireEvent.change(screen.getByLabelText("New page address"), { target: { value: "dupeh/support" } });
    fireEvent.click(screen.getByRole("button", { name: /^Create DupeH page$/ }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalled());
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("saves content with an explicit published choice", async () => {
    mocks.rows = [{ id: "page-1", slug: "dupeh", title: "DupeH", highlight: "", intro: "", seo_description: "", sections: [], published: false, updated_label: "", updated_at: "2026-12-26" }];
    open(); await screen.findByLabelText("Page title");
    fireEvent.change(screen.getByLabelText("Introduction"), { target: { value: "Welcome to DupeH" } });
    fireEvent.click(screen.getByRole("switch", { name: /^Published$/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Save page$/ }));
    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith("Page saved"));
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ intro: "Welcome to DupeH", published: true }));
  });
  it("does not claim success when a write is denied", async () => {
    mocks.failure = true; open(); await screen.findByText("No custom pages yet. Create /dupeh to start editing your main page.");
    fireEvent.click(screen.getByRole("button", { name: /^Create DupeH page$/ }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith("Page save denied"));
    expect(mocks.success).not.toHaveBeenCalled();
  });
});