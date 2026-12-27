import { useQuery } from "@tanstack/react-query";
import { Play, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";

import { Link } from "react-router-dom";
import { twitchWatchPath } from "@/lib/twitch-watch";

type Broadcast = { id: string; title: string; url: string; thumbnailUrl: string | null; createdAt: string; duration: string };

export default function ProfileRecentBroadcasts({ login }: { login: string | null }) {
  const normalized = login?.trim().toLowerCase() ?? "";
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["profile-recent-broadcasts", normalized],
    enabled: /^[a-z0-9_]{2,32}$/.test(normalized),
    staleTime: 5 * 60 * 1000,
    retry: false,
    queryFn: async (): Promise<Broadcast[]> => {
      const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const url = new URL(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/twitch-status`);
      url.searchParams.set("mode", "broadcasts");
      url.searchParams.set("login", normalized);
      const response = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
      const result = await response.json();
      if (!response.ok || result.error || result.fallback || !Array.isArray(result.broadcasts)) throw new Error("Broadcasts unavailable");
      return result.broadcasts;
    },
  });

  if (!/^[a-z0-9_]{2,32}$/.test(normalized)) return null;
  return <section aria-labelledby="profile-recently-live">
    <div className="mb-4 flex items-center gap-2"><Radio className="h-5 w-5 text-primary" /><h2 id="profile-recently-live" className="font-display text-xl font-bold">Recently live</h2></div>
    <Button asChild variant="outline" className="mb-4"><Link to={twitchWatchPath(normalized)}>Watch livestream</Link></Button>
    <p className="mb-4 text-sm text-muted-foreground">Recent saved broadcasts from @{normalized} on Twitch.</p>
    {isPending ? <p role="status" className="text-sm text-muted-foreground">Loading recent broadcasts…</p>
      : isError ? <div role="alert" className="flex flex-wrap items-center gap-3"><p className="text-sm text-muted-foreground">Recent broadcasts couldn’t load.</p><Button variant="outline" size="sm" onClick={() => void refetch()}>Try again</Button></div>
      : !data?.length ? <p className="text-sm text-muted-foreground">No saved broadcasts are available on Twitch.</p>
      : <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {data.map(broadcast => <Link key={broadcast.id} to={twitchWatchPath(normalized, broadcast.id)} aria-label={`Watch broadcast: ${broadcast.title}`} className="group block min-w-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-muted">
            {broadcast.thumbnailUrl ? <img src={broadcast.thumbnailUrl} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Play className="h-10 w-10 text-muted-foreground" />}
            <span className="absolute inset-0 flex items-center justify-center bg-background/30 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><Play className="h-10 w-10 text-foreground" /></span>
            {broadcast.duration && <span className="absolute bottom-2 right-2 rounded bg-video/85 px-1.5 py-0.5 text-xs text-video-foreground">{broadcast.duration}</span>}
          </div>
          <p className="mt-3 line-clamp-2 break-words font-semibold leading-snug">{broadcast.title}</p>
          <p className="mt-1 text-sm text-muted-foreground">Streamed {new Date(broadcast.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</p>
          <span className="mt-1 inline-flex items-center gap-1 text-xs text-primary">Watch here <Play className="h-3 w-3" /></span>
        </Link>)}
      </div>}
  </section>;
}