import { changelogEntryUrl } from './changelog-links.ts';

export type DiscordChangelog = {
  id: string; update_number: number; title: string; content: string; category: string | null;
  version: string | null; entry_date: string | null;
};

export function changelogEmbed(entry: DiscordChangelog) {
  const plain = entry.content.replace(/<br\s*\/?\s*>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<li\b[^>]*>/gi, '\n• ').replace(/<\/li>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  const date = entry.entry_date ? new Date(entry.entry_date) : null;
  const categories: Record<string, string> = {
    feature: '✨ New Feature', improvement: '🔧 Improvement',
    fix: '🐛 Bug Fix', bugfix: '🐛 Bug Fix', 'bug fix': '🐛 Bug Fix',
    security: '🛡️ Security', announcement: '📢 Announcement', update: '📋 Update',
  };
  const category = entry.category?.trim();
  const categoryLabel = category ? categories[category.toLowerCase()] ?? category : '📋 Update';
  const updateUrl = changelogEntryUrl(entry.update_number);
  const fullUpdate = `[Read the full update](${updateUrl})`;
  const summary = plain || 'See the website for this update.';
  return {
    embeds: [{
      author: { name: categoryLabel.slice(0, 256) },
      title: (entry.title || 'Changelog update').slice(0, 256),
      url: updateUrl,
      description: `${summary.length > 3900 ? `${summary.slice(0, 3900)}…` : summary}\n\n${fullUpdate}`,
      color: 0x0082a2,
      ...(date && !Number.isNaN(date.getTime()) ? { timestamp: date.toISOString() } : {}),
      footer: { text: 'Warden Network Changelog' },
      fields: [
        ...(entry.version ? [{ name: 'Version', value: entry.version.slice(0, 1024), inline: true }] : []),
      ],
    }],
    allowed_mentions: { parse: [] },
  };
}

export async function sendChangelogEmbed(webhook: string, entry: DiscordChangelog, send: typeof fetch = fetch, wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))) {
  const url = new URL(webhook);
  if (url.protocol !== 'https:' || url.hostname !== 'discord.com' || !/^\/api\/webhooks\/\d+\/[\w-]+$/.test(url.pathname)) throw new Error('Invalid changelog webhook configuration');
  url.searchParams.set('wait', 'true');
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await send(url.toString(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(changelogEmbed(entry)), signal: AbortSignal.timeout(15000) });
    if (response.ok) {
      const message = await response.json();
      if (typeof message.id !== 'string') throw new Error('Discord did not confirm message delivery');
      return message.id as string;
    }
    if (response.status === 429 && attempt < 3) {
      const body = await response.json().catch(() => ({}));
      const seconds = Number(body.retry_after);
      await wait(Number.isFinite(seconds) ? Math.min(Math.max(seconds * 1000, 1000), 30000) : 5000);
      continue;
    }
    throw new Error(`Discord delivery failed (${response.status})`);
  }
  throw new Error('Discord rate limit prevented delivery');
}