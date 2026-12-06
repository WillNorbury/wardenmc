import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  getManifestForm,
  parseManifestAuthors,
  resolvePluginManifest,
} from "@/lib/plugin-manifest";

const plugin = {
  name: "Original plugin",
  description: "Original summary",
  author: "Original author",
  version: "1.0.0",
};

const version = {
  id: "version-1",
  name: "Manifest plugin",
  description: "Manifest summary",
  authors: ["Alex", "Sam"],
  version: "2.1.0",
};

describe("plugin version manifests", () => {
  it("uses the selected uploaded version's name, description, authors and version", () => {
    expect(resolvePluginManifest(plugin, version)).toEqual({
      name: "Manifest plugin",
      description: "Manifest summary",
      authors: ["Alex", "Sam"],
      version: "2.1.0",
    });
  });

  it("keeps existing plugin details when an uploaded version has no manifest yet", () => {
    expect(resolvePluginManifest(plugin, {
      ...version,
      name: null,
      description: null,
      authors: null,
    })).toEqual({
      name: "Original plugin",
      description: "Original summary",
      authors: ["Original author"],
      version: "2.1.0",
    });
  });

  it("allows a saved manifest to clear its description and authors", () => {
    expect(resolvePluginManifest(plugin, {
      ...version,
      description: "",
      authors: [],
    })).toMatchObject({ description: "", authors: [] });
  });

  it("accepts comma-separated authors and removes duplicate names", () => {
    expect(parseManifestAuthors("Alex, Sam\nAlex, , Taylor")).toEqual(["Alex", "Sam", "Taylor"]);
  });

  it("prefills the editor with the effective details for the chosen version", () => {
    expect(getManifestForm(plugin, version)).toEqual({
      name: "Manifest plugin",
      description: "Manifest summary",
      authors: "Alex, Sam",
      version: "2.1.0",
    });
  });
});

describe("plugin manifest route", () => {
  it("registers owner editor routes without adding them to the public sitemap", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    const sitemap = readFileSync("scripts/generate-sitemap.ts", "utf8");

    expect(app).toContain('<Route path="/plugin/:slug/manifest" element={<PluginManifest />} />');
    expect(app).toContain('<Route path="/plugins/:slug/manifest" element={<PluginManifest />} />');
    expect(sitemap).not.toContain("/plugin/:slug/manifest");
  });
});
