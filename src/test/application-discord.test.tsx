import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Apply from "@/pages/Apply";
import ServerStaffApply from "@/components/site/ServerStaffApply";
import { discordUsernameSchema } from "@/lib/application-discord";

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

const { toastError } = vi.hoisted(() => ({ toastError: vi.fn() }));

vi.mock("sonner", () => ({
  toast: { error: toastError, success: vi.fn(), info: vi.fn() },
}));
vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: { id: "member-1", email: "member@example.com" }, loading: false }),
}));
vi.mock("@/components/site/Footer", () => ({ default: () => null }));
vi.mock("@/components/site/SEO", () => ({ SEO: () => null }));

const applicationType = (slug: string, label: string) => ({
  id: slug,
  slug,
  label,
  description: `${label} application`,
  icon: "ClipboardList",
  color: "primary",
  sort_order: 0,
  enabled: true,
  accepting: true,
  requires_portfolio: slug === "dupeh-media",
  portfolio_label: null,
  intro: null,
  custom_path: null,
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      const chain: any = {
        select: () => chain,
        eq: () => chain,
        order: async () => ({
          data: [applicationType("dupeh-media", "DupeH Media"), applicationType("partner", "Partner")],
          error: null,
        }),
        maybeSingle: async () => ({
          data: table === "application_types" ? { label: "DupeH", accepting: true } : null,
          error: null,
        }),
      };
      return chain;
    },
  },
}));

function wrap(element: React.ReactNode) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>{element}</MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => toastError.mockClear());
afterEach(cleanup);

describe("Required Discord usernames on applications", () => {
  it("requires Discord before continuing the general application", async () => {
    wrap(<Apply fixedSlug="dupeh-media" applicationPath="/dupeh/media" />);
    fireEvent.change(await screen.findByLabelText("Minecraft username *"), { target: { value: "Notch" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(toastError).toHaveBeenCalledWith("Discord username is required");
  });

  it("requires Discord before submitting a partner application", async () => {
    wrap(<Apply fixedSlug="partner" applicationPath="/partner/apply" />);
    fireEvent.change(await screen.findByLabelText("Server name *"), { target: { value: "Example Network" } });
    fireEvent.change(screen.getByLabelText("Server IP or Website *"), { target: { value: "play.example.com" } });
    fireEvent.change(screen.getByLabelText("Your advertisement *"), {
      target: { value: "A community server with regular events and active players." },
    });
    fireEvent.change(screen.getByLabelText("Why partner with us? *"), {
      target: { value: "We want to grow together and support both communities." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit partner application" }));
    expect(toastError).toHaveBeenCalledWith("Discord username is required");
  });

  it("requires Discord before submitting a server staff application", async () => {
    wrap(<ServerStaffApply category="dupeh" server="DupeH" path="/dupeh/apply" />);
    expect(await screen.findByLabelText("Discord username *")).toBeInTheDocument();
    const fields = screen.getAllByRole("textbox");
    fireEvent.change(fields[0], { target: { value: "Notch" } });
    fireEvent.change(fields[2], { target: { value: "UTC" } });
    fireEvent.change(fields[4], { target: { value: "I want to help the community and support its players." } });
    fireEvent.change(fields[5], { target: { value: "Patience and clear communication." } });
    fireEvent.change(fields[6], { target: { value: "14" } });
    fireEvent.change(fields[7], { target: { value: "I would review evidence and explain decisions calmly." } });
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "18" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Submit Application" }));
    expect(toastError).toHaveBeenCalledWith("Discord username is required");
  });

  it("trims a valid Discord username and rejects values over 64 characters", () => {
    expect(discordUsernameSchema.parse("  wardenhq  ")).toBe("wardenhq");
    expect(discordUsernameSchema.safeParse("a".repeat(65)).success).toBe(false);
  });
});
