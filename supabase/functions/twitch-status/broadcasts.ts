type TwitchGet = (path: string, params: Record<string, string>) => Promise<any>;

export async function recentPublicBroadcasts(login: string, twitchGet: TwitchGet, knownLogins: (logins: string[]) => Promise<string[]>) {
  // Reuse the public-profile boundary; never expose arbitrary channel lookups.
  if (!(await knownLogins([login])).includes(login)) return null;
  const users = await twitchGet("/users", { login });
  const user = users?.data?.[0];
  if (!user) return [];
  const videos = await twitchGet("/videos", { user_id: String(user.id), type: "archive", sort: "time", first: "6" });
  return (videos?.data ?? [])
    .filter((video: any) => video.viewable === "public" && video.type === "archive" && String(video.user_id) === String(user.id) && /^\d+$/.test(String(video.id)) && Number.isFinite(Date.parse(video.created_at)))
    .slice(0, 6)
    .map((video: any) => {
      let thumbnailUrl: string | null = null;
      try {
        const thumbnail = new URL(String(video.thumbnail_url).replace(/%\{width\}/g, "640").replace(/%\{height\}/g, "360"));
        if (thumbnail.protocol === "https:" && (thumbnail.hostname === "jtvnw.net" || thumbnail.hostname.endsWith(".jtvnw.net"))) thumbnailUrl = thumbnail.toString();
      } catch { /* Missing thumbnails use the website's video icon. */ }
      return {
        id: String(video.id),
        title: String(video.title || "Twitch broadcast"),
        url: `https://www.twitch.tv/videos/${video.id}`,
        thumbnailUrl,
        createdAt: String(video.created_at),
        duration: String(video.duration ?? ""),
      };
    });
}