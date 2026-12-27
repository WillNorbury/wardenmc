import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import TwitchWatchComments from "@/components/site/TwitchWatchComments";
import { parseTwitchWatch, twitchEmbedUrl } from "@/lib/twitch-watch";
import { userProfilePath } from "@/lib/userSlug";
import { useState } from "react";

export default function Watch() {
  const [params] = useSearchParams();
  const watch = parseTwitchWatch(params);
  const [chat, setChat] = useState(true);
  const query = useQuery({ queryKey: ["twitch-watch", watch?.channel, watch?.videoId], enabled: !!watch, retry: false, refetchInterval: watch?.videoId === "live" ? 60_000 : false, queryFn: async () => {
    const { channel, videoId } = watch!;
    const { data: profiles, error } = await supabase.from("profiles").select("id,display_name,mc_username,avatar_url,twitch_login").eq("twitch_login", channel).limit(1);
    if (error) throw error;
    if (!profiles?.length) throw new Error("This Twitch channel is not linked to a member profile.");
    const url = new URL(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/twitch-status`);
    url.searchParams.set("mode", videoId === "live" ? "live" : "broadcasts");
    url.searchParams.set(videoId === "live" ? "logins" : "login", channel);
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const response = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
    const result = await response.json();
    if (!response.ok || result.error || result.fallback) throw new Error("Twitch could not load. Please try again.");
    if (videoId === "live" && !Array.isArray(result.live)) throw new Error("Twitch status is unavailable.");
    const broadcast = videoId === "live" ? null : result.broadcasts?.find((b: { id: string }) => b.id === videoId);
    if (videoId !== "live" && !broadcast) throw new Error("This saved broadcast is no longer available on Twitch.");
    return { profile: profiles[0], isLive: result.live?.includes(channel), title: broadcast?.title || `${profiles[0].display_name || channel} — Live stream` };
  }});
  if (!watch) return <main className="container py-12"><h1 className="text-2xl font-bold">This watch link is not valid.</h1><Button asChild variant="outline" className="mt-4"><Link to="/live">Browse streams</Link></Button></main>;
  return <main className="mx-auto w-full max-w-[1500px] px-4 py-10 sm:px-8">
    <Button asChild variant="ghost" className="mb-5"><Link to={query.data ? userProfilePath(query.data.profile) : "/live"}>{query.data ? "Back to profile" : "Browse streams"}</Link></Button>
    {query.isPending ? <p role="status">Loading stream…</p> : query.isError ? <div role="alert"><h1 className="text-2xl font-bold">Stream unavailable</h1><p className="my-3">{query.error.message}</p><Button onClick={() => void query.refetch()}>Try again</Button></div> : query.data && <>
      <div className={chat ? "grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]" : "grid gap-6"}>
        <div className="min-w-0">
          <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-video text-video-foreground">
            {watch.videoId === "live" && !query.data.isLive ? <div className="px-6 text-center"><p className="text-xl font-bold">{query.data.profile.display_name} is offline</p><p className="mt-2 text-sm">The player appears here when the stream starts.</p></div> : <iframe src={twitchEmbedUrl(watch.channel, watch.videoId, window.location.hostname)} title={`${watch.channel} Twitch player`} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen className="h-full w-full border-0" />}
          </div>
          <h1 className="mt-5 break-words font-display text-2xl font-bold sm:text-3xl">{query.data.title}</h1>
          <div className="my-4 flex flex-wrap items-center gap-3"><Button asChild variant="outline"><Link to={userProfilePath(query.data.profile)}>{query.data.profile.display_name}</Link></Button><Button variant="outline" onClick={() => setChat(c => !c)}>{chat ? "Hide Twitch chat" : "Show Twitch chat"}</Button><a className="text-sm text-primary underline" href={watch.videoId === "live" ? `https://www.twitch.tv/${watch.channel}` : `https://www.twitch.tv/videos/${watch.videoId}`} target="_blank" rel="noopener noreferrer">Open on Twitch</a></div>
          <p className="mb-7 text-sm text-muted-foreground">Playback starts muted when your browser requires it. Use the Twitch player controls to enable sound.</p>
          <TwitchWatchComments key={`${watch.channel}:${watch.videoId}`} channel={watch.channel} videoId={watch.videoId} />
        </div>
        {chat && <aside aria-label="Twitch chat" className="min-w-0"><h2 className="mb-3 text-lg font-bold">Twitch chat</h2><iframe title={`${watch.channel} Twitch chat`} src={`https://www.twitch.tv/embed/${watch.channel}/chat?darkpopout&parent=${encodeURIComponent(window.location.hostname)}`} className="h-[540px] w-full rounded-xl border border-border lg:h-[720px]" /><p className="mt-2 text-xs text-muted-foreground">Twitch chat uses your Twitch account. Saved broadcasts show the channel’s current chat, not replay chat.</p></aside>}
      </div>
    </>}
  </main>;
}
