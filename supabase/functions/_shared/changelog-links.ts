// Shared by website links and announcements; IDs remain stable when entries are reordered.
export const changelogEntryPath = (id: string) => `/changelog/${encodeURIComponent(id)}`;
export const changelogEntryUrl = (id: string) => `https://warden.rip${changelogEntryPath(id)}`;
