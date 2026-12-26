import { render, screen, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dupeHCurrentStatus, dupeHUptime, withDupeHService } from "@/lib/dupeh-status";
import DupeHStatus from "@/pages/DupeHStatus";
const mocks = vi.hoisted(() => ({ fail: false, rpc: vi.fn() }));
vi.mock("@/components/site/SEO", () => ({ SEO: () => null }));
vi.mock("@/components/site/Footer", () => ({ default: () => null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: (name: string, args: unknown) => {
  mocks.rpc(name, args);
  return Promise.resolve({ data: name === "get_uptime_daily" ? [{ service_key: "minecraft", total_checks: 100, up_checks: 100 }] : [], error: mocks.fail ? new Error("Unavailable") : null });
} } }));
afterEach(() => { cleanup(); mocks.fail = false; vi.clearAllMocks(); });
const now = Date.parse("2026-12-26T11:00:00Z");
describe("DupeH status rules", () => {
  it("counts only DupeH checks with weighted uptime", () => {
    expect(dupeHUptime([{ service_key: "dupeh", total_checks: 10, up_checks: 5 }, { service_key: "dupeh", total_checks: 90, up_checks: 90 }, { service_key: "minecraft", total_checks: 100, up_checks: 0 }])).toBe(95);
    expect(dupeHUptime([{ service_key: "minecraft", total_checks: 100, up_checks: 100 }])).toBeNull();
  });
  it("does not report old or missing checks as operational", () => {
    expect(dupeHCurrentStatus(undefined, false, now)).toBe("Status unknown");
    expect(dupeHCurrentStatus({ checked_at: "2026-12-26T10:40:00Z", is_up: true, latency_ms: 0 }, false, now)).toBe("Status unknown");
  });
  it("uses the latest check and active incidents for current health", () => {
    const check = { checked_at: "2026-12-26T10:59:00Z", is_up: true, latency_ms: 1 };
    expect(dupeHCurrentStatus(check, false, now)).toBe("Operational");
    expect(dupeHCurrentStatus(check, true, now)).toBe("Offline");
    expect(dupeHCurrentStatus({ ...check, is_up: false }, false, now)).toBe("Offline");
  });
  it("includes DupeH with defaults and saved services without duplicates", () => {
    expect(withDupeHService([{ key: "website" }]).map(x => x.key)).toEqual(["website", "dupeh"]);
    expect(withDupeHService([{ key: "dupeh" }])).toEqual([{ key: "dupeh" }]);
  });
  it("shows no history instead of borrowing Minecraft uptime", async () => {
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><DupeHStatus /></MemoryRouter></QueryClientProvider>);
    await screen.findByText("Waiting for the first DupeH monitoring check. No uptime history has been recorded yet.");
    expect(screen.getByRole("heading", { name: "Status unknown" })).toBeInTheDocument();
    expect(mocks.rpc).toHaveBeenCalledWith("get_public_uptime_checks_for_service", { _service_key: "dupeh", _limit: 30 });
  });
  it("shows a lookup failure rather than a healthy status", async () => {
    mocks.fail = true;
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><DupeHStatus /></MemoryRouter></QueryClientProvider>);
    expect(await screen.findByRole("alert")).toHaveTextContent("Status is unknown");
  });
});
