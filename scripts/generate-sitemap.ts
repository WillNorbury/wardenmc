// Runs before `vite dev` and `vite build` (predev/prebuild hooks); writes public/sitemap.xml.

import { writeFileSync } from "fs"
import { resolve } from "path"
import { customApplicationPathError } from "../src/lib/application-paths"
import { dupeHSlugError } from "../src/lib/dupeh-pages"

const BASE_URL = "https://warden.rip"

interface SitemapEntry {
  path: string
  lastmod?: string
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never"
  priority?: string
}

// Only public pages that exist in src/App.tsx. Sign-in, profile, admin and
// other private screens are left out on purpose.
export const entries: SitemapEntry[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/information", changefreq: "monthly", priority: "0.7" },
  { path: "/network", changefreq: "weekly", priority: "0.8" },
  { path: "/discover", changefreq: "daily", priority: "0.8" },
  { path: "/plugins", changefreq: "daily", priority: "0.9" },
  { path: "/plugins/categories", changefreq: "weekly", priority: "0.7" },
  { path: "/plugins/developers", changefreq: "weekly", priority: "0.7" },
  { path: "/organizations", changefreq: "weekly", priority: "0.7" },
  { path: "/posts", changefreq: "daily", priority: "0.7" },
  { path: "/chat", changefreq: "daily", priority: "0.6" },
  { path: "/subscribe", changefreq: "yearly", priority: "0.3" },
  { path: "/unsubscribe", changefreq: "yearly", priority: "0.3" },
  { path: "/partners", changefreq: "weekly", priority: "0.7" },
  { path: "/staff", changefreq: "monthly", priority: "0.6" },
  { path: "/users", changefreq: "daily", priority: "0.5" },
  { path: "/discord", changefreq: "monthly", priority: "0.6" },
  { path: "/bot", changefreq: "monthly", priority: "0.6" },
  { path: "/bot/commands", changefreq: "weekly", priority: "0.6" },
  { path: "/forums", changefreq: "weekly", priority: "0.6" },
  { path: "/forums/how-to-apply-for-staff", changefreq: "monthly", priority: "0.6" },
  // /watch requires a channel/video query; profile shelves provide those links.
  { path: "/live", changefreq: "hourly", priority: "0.6" },
  { path: "/clips", changefreq: "daily", priority: "0.6" },
  { path: "/punishments", changefreq: "daily", priority: "0.5" },
  { path: "/ban-appeals", changefreq: "monthly", priority: "0.6" },
  { path: "/skywarssmp/apply", changefreq: "monthly", priority: "0.6" },
  { path: "/dupeh/apply", changefreq: "monthly", priority: "0.6" },
  { path: "/dupeh", changefreq: "weekly", priority: "0.6" },
  { path: "/dupeh/status", changefreq: "hourly", priority: "0.6" },
  { path: "/dupeh/support", changefreq: "monthly", priority: "0.6" },
  { path: "/changelog", changefreq: "weekly", priority: "0.6" },
]

function generateSitemap(entries: SitemapEntry[]) {
  const urls = entries.map((e) =>
    [
      `  <url>`,
      `    <loc>${BASE_URL}${e.path}</loc>`,
      e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
      e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
      e.priority ? `    <priority>${e.priority}</priority>` : null,
      `  </url>`,
    ]
      .filter(Boolean)
      .join("\n"),
  )

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...urls,
    `</urlset>`,
  ].join("\n")
}

// Custom application forms are public entry points, just like the built-in server forms.
const backend = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (backend && key) {
  const response = await fetch(`${backend}/rest/v1/application_types?select=custom_path&enabled=eq.true&custom_path=not.is.null&order=id&limit=1000`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`Could not load application addresses (${response.status})`);
  const types = await response.json() as { custom_path: string }[];
  for (const type of types) if (!customApplicationPathError(type.custom_path))
    entries.push({ path: type.custom_path, changefreq: "monthly", priority: "0.6" });
  let offset = 0;
  while (true) {
    const pagesResponse = await fetch(`${backend}/rest/v1/site_pages?select=slug,updated_at&published=eq.true&slug=like.dupeh/%&order=slug&limit=100&offset=${offset}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(30000),
    });
    if (!pagesResponse.ok) throw new Error(`Could not load DupeH pages (${pagesResponse.status})`);
    const pages = await pagesResponse.json() as { slug: string; updated_at: string }[];
    if (!pages.length) break;
    for (const page of pages) if (!dupeHSlugError(page.slug)) entries.push({ path: `/${page.slug}`, lastmod: page.updated_at, changefreq: "monthly", priority: "0.5" });
    offset += pages.length;
  }
}
writeFileSync(resolve("public/sitemap.xml"), generateSitemap(entries))
console.log(`sitemap.xml written (${entries.length} entries)`)
