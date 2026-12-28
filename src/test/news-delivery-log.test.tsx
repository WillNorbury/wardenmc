import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NewsDeliveryLogDialog } from "@/components/admin/NewsDeliveryLogDialog";

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: mocks.rpc } }));

describe("news email delivery log", () => {
  beforeEach(() => mocks.rpc.mockReset());

  it("shows latest statuses, counts and failure details from the protected lookup", async () => {
    mocks.rpc.mockResolvedValue({
      data: [
        { id: "1", recipient_masked: "a***@example.test", status: "sent", error: null, is_test: false, created_at: "2026-12-28T00:00:00Z" },
        { id: "2", recipient_masked: "b***@example.test", status: "queued", error: null, is_test: false, created_at: "2026-12-28T00:01:00Z" },
        { id: "3", recipient_masked: "c***@example.test", status: "bounced", error: "Permanent bounce", is_test: false, created_at: "2026-12-28T00:02:00Z" },
        { id: "4", recipient_masked: "d***@example.test", status: "suppressed", error: null, is_test: true, created_at: "2026-12-28T00:03:00Z" },
      ],
    });

    render(<NewsDeliveryLogDialog open onOpenChange={vi.fn()} newsId="news-1" />);

    expect(await screen.findByText("Sent 1")).toBeInTheDocument();
    expect(screen.getByText("Pending 1")).toBeInTheDocument();
    expect(screen.getByText("Failed 1")).toBeInTheDocument();
    expect(screen.getByText("Suppressed 1")).toBeInTheDocument();
    expect(screen.getByText("Permanent bounce")).toBeInTheDocument();
    expect(mocks.rpc).toHaveBeenCalledWith("get_news_email_delivery_log", { p_news_id: "news-1" });
  });
});
