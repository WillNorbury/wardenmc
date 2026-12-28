// Static HTML lets non-JavaScript link fetchers read clip-specific metadata.
// Only public listed rows are fetched; private storage paths never enter HTML.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CLIP_ID, MAX_CLIP_SHARE_PAGES, renderClipSharePage, type ShareClip } from './clip-share-page';
import thumbnail from '../src/assets/clip-90588f73-preview.jpg.asset.json';

async function main() {
  const backend = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!backend || !key) throw new Error('Clip share generation requires the public app configuration');
  const response = await fetch(`${backend}/rest/v1/community_clips?select=id,title,description,user_id,storage_path&order=created_at.desc&limit=${MAX_CLIP_SHARE_PAGES}`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Could not load public clips (${response.status})`);
  const clips = (await response.json() as ShareClip[]).filter(c => CLIP_ID.test(c.id) && c.storage_path?.split('/')[0] === c.user_id).slice(0, MAX_CLIP_SHARE_PAGES);
  const directory = resolve('public/clip-share');
  mkdirSync(directory, { recursive: true });
  for (const file of readdirSync(directory)) if (/^[0-9a-f-]+\.html$/i.test(file)) rmSync(resolve(directory, file));
  for (const clip of clips) {
    const image = clip.id === '90588f73-f7e1-431f-8df2-d8646e8cab1d' ? new URL(thumbnail.url, 'https://wardenhq.xyz').href : undefined;
    writeFileSync(resolve(directory, `${clip.id}.html`), renderClipSharePage(clip, backend, image));
  }
  const sitemapPath = resolve('public/sitemap.xml');
  let sitemap = readFileSync(sitemapPath, 'utf8').replace(/\s*<url>\s*<loc>https:\/\/(?:warden\.rip|wardenhq\.xyz)\/clip-share\/[^<]+<\/loc>[\s\S]*?<\/url>/g, '');
  sitemap = sitemap.replace('</urlset>', clips.map(c => `  <url><loc>https://wardenhq.xyz/clip-share/${c.id}.html</loc></url>`).join('\n') + '\n</urlset>');
  writeFileSync(sitemapPath, sitemap);
  console.log(`Generated ${clips.length} clip share pages (cap ${MAX_CLIP_SHARE_PAGES})`);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
