import { MemoryRouter } from "react-router-dom";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import ProfileRecentBroadcasts from "@/components/site/ProfileRecentBroadcasts";
import { recentPublicBroadcasts } from "../../supabase/functions/twitch-status/broadcasts";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function show(login: string | null) {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><ProfileRecentBroadcasts login={login} /></MemoryRouter></QueryClientProvider>);
}

describe("recent public broadcasts", () => {
  it("does not query unlinked or unknown channels", async () => {
    const get = vi.fn();
    expect(await recentPublicBroadcasts("unlinked", get, async () => [])).toBeNull();
    expect(get).not.toHaveBeenCalled();
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    show(null);
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.queryByText("Recently live")).not.toBeInTheDocument();
  });

  it("shows only that channel's public archived broadcasts with safe watch links", async () => {
    const base = { id: "12", user_id: "9", viewable: "public", type: "archive", title: "Minecraft stream", created_at: "2026-12-24T04:39:55Z", thumbnail_url: "https://static-cdn.jtvnw.net/thumb-%{width}x%{height}.jpg" };
    const get = vi.fn().mockResolvedValueOnce({ data: [{ id: "9" }] }).mockResolvedValueOnce({ data: [base, { ...base, id: "13", viewable: "private" }, { ...base, id: "14", user_id: "10" }, { ...base, id: "15", type: "highlight" }] });
    const videos = await recentPublicBroadcasts("linked", get, async logins => logins);
    expect(get).toHaveBeenLastCalledWith("/videos", { user_id: "9", type: "archive", sort: "time", first: "6" });
    expect(videos).toHaveLength(1);
    expect(videos![0]).toMatchObject({ url: "https://www.twitch.tv/videos/12", thumbnailUrl: "https://static-cdn.jtvnw.net/thumb-640x360.jpg" });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ broadcasts: videos }) }));
    show("linked");
    expect(await screen.findByRole("link", { name: "Watch broadcast: Minecraft stream" })).toHaveAttribute("href", "/watch?v=12&channel=linked");
  });

  it("distinguishes missing saved broadcasts from a failed lookup", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ broadcasts: [] }) }));
    show("linked");
    expect(await screen.findByText("No saved broadcasts are available on Twitch.")).toBeInTheDocument();
    cleanup();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ fallback: true, error: "TWITCH_SERVICE_UNAVAILABLE" }) }));
    show("linked");
    expect(await screen.findByRole("alert")).toHaveTextContent("Recent broadcasts couldn’t load.");
    expect(screen.queryByText("No saved broadcasts are available on Twitch.")).not.toBeInTheDocument();
  });
});