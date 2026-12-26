import { describe, expect, it, vi } from 'vitest';
import { publishedChangelogNumber } from '../../supabase/functions/_shared/changelog-links';

describe('Published update numbers', () => {
  const entry = { id: '11111111-1111-4111-8111-111111111111', entry_date: '2026-12-26', created_at: '2026-12-26T11:00:00Z' };
  it('uses the published count before the entry, including date, time and ID tie breakers', async () => {
    const query: any = { select: vi.fn(() => query), eq: vi.fn(() => query), or: vi.fn(async () => ({ count: 233, error: null })) };
    expect(await publishedChangelogNumber({ from: () => query }, entry)).toBe(234);
    expect(query.eq).toHaveBeenCalledWith('published', true);
    expect(query.or).toHaveBeenCalledWith(`entry_date.lt.${entry.entry_date},and(entry_date.eq.${entry.entry_date},created_at.lt.${entry.created_at}),and(entry_date.eq.${entry.entry_date},created_at.eq.${entry.created_at},id.lt.${entry.id})`);
  });
  it('does not send a guessed number if the lookup fails', async () => {
    const query: any = { select: () => query, eq: () => query, or: async () => ({ count: null, error: new Error('Lookup failed') }) };
    await expect(publishedChangelogNumber({ from: () => query }, entry)).rejects.toThrow('Could not resolve update number');
  });
});
