import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { applicationPath, customApplicationPathError, closedApplicationMessage } from "@/lib/application-paths";
import ServerStaffApply from "@/components/site/ServerStaffApply";
import { ApplyTypesAdminSection } from "@/components/admin/ApplyTypesAdminSection";
const { insert } = vi.hoisted(() => ({ insert: vi.fn() }));
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ user: null, loading: false }) }));
vi.mock("@/components/site/Footer", () => ({ default: () => null }));
vi.mock("@/lib/logEvent", () => ({ logWebsiteEvent: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => {
  const chain: any = { select: () => chain, eq: () => chain,
    maybeSingle: async () => ({ data: { label: "DupeH", accepting: false }, error: null }),
    order: async () => ({ data: [], error: null }), insert };
  return chain;
} } }));
afterEach(cleanup);
function wrap(element: React.ReactNode) {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter>{element}</MemoryRouter></QueryClientProvider>);
}
describe("Application custom addresses", () => {
  it("uses the custom address ahead of defaults, while retaining server defaults", () => {
    expect(applicationPath({ slug: "dupeh", custom_path: "/recruit/dupeh" })).toBe("/recruit/dupeh");
    expect(applicationPath({ slug: "dupeh" })).toBe("/dupeh/apply");
    expect(applicationPath({ slug: "dupeh-media" })).toBe("/dupeh/media");
    expect(applicationPath({ slug: "builder" })).toBe("/apply/builder");
  });
  it("accepts optional local addresses", () => {
    expect(customApplicationPathError("")).toBeNull();
    expect(customApplicationPathError("/recruitment/staff-team")).toBeNull();
  });
  it.each(["https://example.com", "//example.com", "/staff", "/admin/new", "/auth", "/apply/custom", "/@name", "/bad?x=1", "/bad#x", "/bad/../x", "/Bad", "/bad/", "/" + "a".repeat(161)])("rejects unsafe or reserved address %s", value => {
    expect(customApplicationPathError(value)).not.toBeNull();
  });
  it("names the closed application exactly as requested", () => {
    expect(closedApplicationMessage("Staff")).toBe("Applications are closed for Staff");
  });
  it("shows closed DupeH to signed-out visitors instead of its form", async () => {
    wrap(<ServerStaffApply category="dupeh" server="DupeH" path="/dupeh/apply" />);
    expect(await screen.findByRole("heading", { name: "Applications are closed for DupeH" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Submit Application" })).not.toBeInTheDocument();
  });
  it("lets Admin enter a custom address and rejects a reserved address before saving", async () => {
    wrap(<ApplyTypesAdminSection />);
    await screen.findByText("No application types yet — create one to start accepting applications.");
    fireEvent.click(screen.getByRole("button", { name: "New type" }));
    fireEvent.change(screen.getByLabelText("Label *"), { target: { value: "Staff" } });
    fireEvent.change(screen.getByLabelText("Custom application address"), { target: { value: "/admin" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(insert).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Custom application address")).toHaveValue("/admin");
  });
});
