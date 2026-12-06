export type PluginManifestProject = {
  name: string;
  description: string | null;
  author: string | null;
  version: string | null;
};

export type PluginManifestVersion = {
  id: string;
  name: string | null;
  description: string | null;
  authors: string[] | null;
  version: string;
};

export type ResolvedPluginManifest = {
  name: string;
  description: string;
  authors: string[];
  version: string;
};

export const parseManifestAuthors = (value: string): string[] => {
  const seen = new Set<string>();
  const authors: string[] = [];

  for (const part of value.split(/[,\n]/)) {
    const author = part.trim();
    const key = author.toLocaleLowerCase();
    if (!author || seen.has(key)) continue;
    seen.add(key);
    authors.push(author);
  }

  return authors;
};

export const resolvePluginManifest = (
  plugin: PluginManifestProject,
  version?: PluginManifestVersion | null,
): ResolvedPluginManifest => ({
  name: version?.name ?? plugin.name,
  description: version?.description ?? plugin.description ?? "",
  authors: version?.authors ?? parseManifestAuthors(plugin.author ?? ""),
  version: version?.version ?? plugin.version ?? "",
});

export const getManifestForm = (
  plugin: PluginManifestProject,
  version: PluginManifestVersion,
) => {
  const manifest = resolvePluginManifest(plugin, version);
  return {
    name: manifest.name,
    description: manifest.description,
    authors: manifest.authors.join(", "),
    version: manifest.version,
  };
};
