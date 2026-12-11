export type ChatMessage = { id: string; author: string; avatar: string | null; content: string; at: string; fromWebsite: boolean; rank?: string | null };

export const WEB_PREFIX = "[Web] ";

/** Turns raw Discord channel messages into the safe, oldest-first list the website shows. */
export function toChatMessages(raw: any[]): ChatMessage[] {
  return (Array.isArray(raw) ? raw : [])
    .filter((m) => m && (m.type === 0 || m.type === 19) && (m.content || m.embeds?.length))
    .map((m) => {
      let content = String(m.content ?? "");
      if (!content && m.embeds?.[0]) content = String(m.embeds[0].description ?? m.embeds[0].title ?? m.embeds[0].author?.name ?? "");
      let author = String(m.member?.nick ?? m.author?.global_name ?? m.author?.username ?? "Unknown");
      let fromWebsite = false;
      const web = /^\*\*\[Web\] ([A-Za-z0-9_]{3,16})\*\*: ([\s\S]*)$/.exec(content);
      let rank: string | null = null;
      if (web) { author = web[1]; content = web[2]; fromWebsite = true; }
      else {
        // In-game lines relayed by the server bridge: "**Rank** Player ➡ message"
        const game = /^(?:\*\*([^*]{1,32})\*\* )?(\S{1,40}) ➡ ([\s\S]*)$/.exec(content);
        if (game) { rank = game[1] ?? null; author = game[2].replace(/\\_/g, "_"); content = game[3]; }
      }
      content = content.replace(/\\([_*~`|\\])/g, "$1");
      const avatar = m.author?.avatar && m.author?.id ? `https://cdn.discordapp.com/avatars/${m.author.id}/${m.author.avatar}.png?size=64` : null;
      return { id: String(m.id), author: author.slice(0, 64), avatar, content: content.slice(0, 2000), rank, at: String(m.timestamp), fromWebsite };
    })
    .filter((m) => m.content.trim().length > 0)
    .reverse();
}

/** Validates an outgoing website message; returns an error reason or the cleaned text. */
export function cleanOutgoing(text: unknown): { ok: true; text: string } | { ok: false; error: string } {
  if (typeof text !== "string") return { ok: false, error: "Message is required" };
  const t = text.replace(/[\r\n]+/g, " ").replace(/@(everyone|here)/gi, "@\u200b$1").trim();
  if (!t) return { ok: false, error: "Message is required" };
  if (t.length > 256) return { ok: false, error: "Messages can be at most 256 characters" };
  return { ok: true, text: t };
}

export function formatOutgoing(mc: string, text: string) {
  return `**${WEB_PREFIX}${mc}**: ${text}`;
}
