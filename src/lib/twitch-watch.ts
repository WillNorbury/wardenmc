export function twitchWatchPath(channel: string, videoId = "live") {
  const login = channel.trim().toLowerCase();
  return `/watch?${new URLSearchParams(videoId === "live" ? { v: `live:${login}` } : { v: videoId, channel: login })}`;
}
export function parseTwitchWatch(params: URLSearchParams) {
  const v = params.get("v") ?? "";
  const live = v.startsWith("live:");
  const channel = (live ? v.slice(5) : params.get("channel") ?? "").toLowerCase();
  const videoId = live ? "live" : v;
  if (!/^[a-z0-9_]{2,32}$/.test(channel) || (!live && !/^\d{1,30}$/.test(v))) return null;
  return { channel, videoId };
}
export function twitchEmbedUrl(channel: string, videoId: string, hostname: string) {
  const params = new URLSearchParams({ parent: hostname, autoplay: "true", muted: "true" });
  params.set(videoId === "live" ? "channel" : "video", videoId === "live" ? channel : `v${videoId}`);
  return `https://player.twitch.tv/?${params}`;
}
