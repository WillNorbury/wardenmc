import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { HelmetProvider } from "react-helmet-async";
import Support from "@/pages/Support";

const mocks = vi.hoisted(() => ({ invoke: vi.fn(async () => ({ data: { success: true, id: "saved-id" }, error: null })), eq: vi.fn() }));
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ user: { id: "member" }, loading: false }) }));
vi.mock("@/components/site/Footer", () => ({ default: () => null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: mocks.invoke }, from: () => {
  const chain: any = { select: () => chain, eq: (key: string, value: string) => { mocks.eq(key, value); return chain; }, order: () => chain, limit: () => chain, then: (callback: any) => Promise.resolve({ data: [], error: null }).then(callback) }; return chain;
} } }));

describe("DupeH support submission", () => {
  it("tags the submitted ticket and scopes the member list even with a replacement subject", async () => {
    render(<HelmetProvider><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={["/dupeh/support"]}><Support network="DupeH" /></MemoryRouter></QueryClientProvider></HelmetProvider>);
    fireEvent.change(screen.getByLabelText("Subject"), { target: { value: "Connection trouble" } });
    fireEvent.change(screen.getByLabelText("Details & evidence links"), { target: { value: "I cannot connect to the server." } });
    fireEvent.submit(screen.getByLabelText("Subject").closest("form")!);
    await waitFor(() => expect(mocks.invoke).toHaveBeenCalledWith("submit-support", { body: expect.objectContaining({ subject: "Connection trouble", network: "dupeh" }) }));
    expect(mocks.eq).toHaveBeenCalledWith("network", "dupeh");
    expect(mocks.eq).toHaveBeenCalledWith("user_id", "member");
  });
});