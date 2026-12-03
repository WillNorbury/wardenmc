import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { changelogEmbed, sendChangelogEmbed } from '../../supabase/functions/_shared/changelog-discord';

const entry = { id: 'entry', title: 'An update', content: '<p>New feature</p><p>Second paragraph</p>', category: 'feature', version: '1.2', entry_date: '2026-12-03' };
const webhook = 'https://discord.com/api/webhooks/123/test-token';
beforeAll(() => vi.stubGlobal('AbortSignal', { timeout: () => new AbortController().signal }));
afterAll(() => vi.unstubAllGlobals());
describe('changelog Discord embeds', () => {
  it('uses embeds for old and new updates, with mentions disabled', () => {
    for (const entry_date of ['2026-06-01', '2026-12-03']) {
      const payload = changelogEmbed({ ...entry, entry_date });
      expect(payload.embeds[0].title).toBe('An update');
      expect(payload.embeds[0].description).toBe('New feature\n\nSecond paragraph');
      expect(payload.embeds[0].timestamp).toBe(`${entry_date}T00:00:00.000Z`);
      expect(payload.allowed_mentions.parse).toEqual([]);
    }
  });
  it('keeps large updates within Discord embed limits', () => {
    const embed = changelogEmbed({ ...entry, title: 'a'.repeat(300), content: 'b'.repeat(10000) }).embeds[0];
    expect(embed.title.length).toBe(256);
    expect(embed.description.length).toBeLessThanOrEqual(4096);
    expect(embed.description).toContain('Read the full update');
  });
  it('waits and retries Discord rate limits, requiring a confirmed message', async () => {
    const send = vi.fn().mockResolvedValueOnce(Response.json({ retry_after: 2 }, { status: 429 })).mockResolvedValueOnce(Response.json({ id: 'message-1' }));
    const wait = vi.fn().mockResolvedValue(undefined);
    expect(await sendChangelogEmbed(webhook, entry, send, wait)).toBe('message-1');
    expect(wait).toHaveBeenCalledWith(2000);
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0][0]).toContain('?wait=true');
  });
  it('does not report failed messages as delivered', async () => {
    const send = vi.fn().mockResolvedValue(Response.json({ error: 'not found' }, { status: 404 }));
    await expect(sendChangelogEmbed(webhook, entry, send)).rejects.toThrow('Discord delivery failed (404)');
    expect(send).toHaveBeenCalledTimes(1);
  });
  it('rejects non-Discord destinations before sending', async () => {
    const send = vi.fn();
    await expect(sendChangelogEmbed('https://example.com/api/webhooks/123/token', entry, send)).rejects.toThrow('Invalid changelog webhook');
    expect(send).not.toHaveBeenCalled();
  });
});