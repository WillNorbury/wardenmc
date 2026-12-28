// Update numbers follow the website's published ordering (oldest first).
export const changelogEntryPath = (number: number) => `/changelog/${number}`;
export const changelogEntryUrl = (number: number) => `https://wardenhq.xyz${changelogEntryPath(number)}`;

export async function publishedChangelogNumber(client: { from: (table: string) => any }, entry: { id: string; entry_date: string; created_at: string }): Promise<number> {
  const { count, error } = await client.from('changelog_entries')
    .select('id', { count: 'exact', head: true }).eq('published', true)
    .or(`entry_date.lt.${entry.entry_date},and(entry_date.eq.${entry.entry_date},created_at.lt.${entry.created_at}),and(entry_date.eq.${entry.entry_date},created_at.eq.${entry.created_at},id.lt.${entry.id})`);
  if (error || count === null) throw new Error('Could not resolve update number');
  return count + 1;
}
