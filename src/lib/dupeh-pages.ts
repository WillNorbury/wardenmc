export type DupeHSection = { id: string; heading: string; body: string[] };

export function dupeHSlugError(slug: string): string | null {
  if (slug === "dupeh") return null;
  if (!/^dupeh\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 160)
    return "Use /dupeh or a single lowercase page name such as /dupeh/rules.";
  if (["dupeh/apply", "dupeh/media", "dupeh/support", "dupeh/status"].includes(slug))
    return "Applications, Support and Status already have their own pages. Choose another address.";
  return null;
}

export function dupeHSections(value: unknown): DupeHSection[] {
  if (!Array.isArray(value)) return [];
  return value.filter((section): section is DupeHSection => !!section && typeof section.id === "string" && typeof section.heading === "string" && Array.isArray(section.body) && section.body.every((line: unknown) => typeof line === "string"));
}