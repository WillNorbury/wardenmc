import { render, screen, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Changelog from "@/pages/Changelog";
const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const make = (id: string, title: string) => ({ id, title, content: "Update details", category: "feature", version: null, entry_date: "2026-12-26", image_url: null });
const mocks = vi.hoisted(() => ({ rows: [] as any[], detail: null as any, eq: vi.fn() }));
vi.mock("@/components/site/SEO", () => ({ SEO: () => null }));
vi.mock("@/components/site/Footer", () => ({ default: () => null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => {
  const chain: any = { select: () => chain, eq: (key: string, value: unknown) => { mocks.eq(key, value); return chain; }, order: () => chain, range: async (start: number, end: number) => ({ data: mocks.rows.slice(start, end + 1), error: null }), maybeSingle: async () => ({ data: mocks.detail, error: null }) };
  return chain;
} } }));
const open = (path: string) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={[path]}><Routes><Route path="/changelog" element={<Changelog />} /><Route path="/changelog/:number" element={<Changelog />} /></Routes></MemoryRouter></QueryClientProvider>);
beforeEach(() => vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.clearAllMocks(); mocks.rows = []; mocks.detail = null; });
describe("Stable changelog entry addresses", () => {
  it("reads the actual published entry by ID even outside the loaded list", async () => {
    mocks.detail = make(A, "Chosen update"); open(`/changelog/${A}`);
    expect(await screen.findByRole("heading", { name: "Chosen update" })).toBeInTheDocument();
    expect(mocks.eq).toHaveBeenCalledWith("id", A);
    expect(mocks.eq).toHaveBeenCalledWith("published", true);
  });
  it("preserves numbered bookmarks and uses IDs for adjacent updates", async () => {
    mocks.rows = [make(B, "Newer update"), make(A, "Older update")]; open("/changelog/1");
    await screen.findByRole("heading", { name: /Older update/ });
    expect(screen.getByRole("link", { name: /#2/ })).toHaveAttribute("href", `/changelog/${B}`);
  });
  it("uses entry IDs for list links", async () => {
    mocks.rows = [make(A, "An update")]; open("/changelog");
    expect(await screen.findByRole("link", { name: /Read full update/ })).toHaveAttribute("href", `/changelog/${A}`);
  });
  it("does not fall back to another entry for a missing ID", async () => {
    mocks.rows = [make(B, "Different update")]; open(`/changelog/${A}`);
    await screen.findByText(`Update #${A} doesn't exist.`);
    expect(screen.queryByRole("heading", { name: /Different update/ })).not.toBeInTheDocument();
  });
});
