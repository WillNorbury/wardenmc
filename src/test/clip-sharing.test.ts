import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import { renderClipSharePage, MAX_CLIP_SHARE_PAGES } from '../../scripts/clip-share-page';
const id = '90588f73-f7e1-431f-8df2-d8646e8cab1d';
const clip = { id, title: 'Bush what the hell?', description: 'What are you doing bush?', storage_path: 'owner/video.mp4', user_id: 'owner' };

function playbackFixture(row: typeof clip | null, method = 'GET') {
  let handler: (req: Request) => Promise<Response>;
  const fetchVideo = vi.fn(async () => new Response(method === 'HEAD' ? null : 'video bytes', { status: 206, headers: { 'Content-Type': 'video/mp4', 'Content-Range': 'bytes 0-10/100', 'Accept-Ranges': 'bytes' } }));
  const createSignedUrl = vi.fn(async () => ({ data: { signedUrl: 'https://storage.example.test/signed' }, error: null }));
  const q: any = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: row, error: null }) };
  const source = readFileSync('supabase/functions/clip-playback-urls/index.ts', 'utf8').replace(/^import[^\n]*\n/gm, '');
  const z = { string: () => ({ uuid: () => ({ safeParse: (value: string) => ({ success: /^[0-9a-f-]{36}$/.test(value), data: value }) }) }) };
  runInNewContext(ts.transpile(source, { target: ts.ScriptTarget.ES2022 }), { Deno: { env: { get: () => 'test-config' }, serve: (fn: typeof handler) => { handler = fn; } }, createClient: () => ({ from: () => q, storage: { from: () => ({ createSignedUrl }) } }), fetch: fetchVideo, z, corsHeaders: {}, URL, Response, Headers });
  return { call: (clipId = id) => handler(new Request(`https://example.test/?clip=${clipId}`, { method, headers: { Range: 'bytes=0-10' } })), fetchVideo, createSignedUrl };
}
describe('clip share previews', () => {
  it('serves clip-specific metadata with a stable video address, not a storage token', () => {
    const html = renderClipSharePage(clip, 'https://backend.example.test', 'https://wardenhq.xyz/thumbnail.jpg');
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(clip.title);
    expect(doc.querySelector('meta[property="og:video"]')?.getAttribute('content')).toBe(`https://backend.example.test/functions/v1/clip-playback-urls?clip=${id}`);
    expect(doc.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe('https://wardenhq.xyz/thumbnail.jpg');
    expect(html).not.toContain('owner/video.mp4');
    expect(MAX_CLIP_SHARE_PAGES).toBeLessThan(50000);
  });
  it('escapes member content rather than allowing scripts into share HTML', () => {
    const html = renderClipSharePage({ ...clip, title: '"><script>alert(1)</script>', description: '<img onerror="alert(1)">' }, 'https://backend.example.test');
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelectorAll('script')).toHaveLength(1);
    expect(doc.querySelector('script')?.textContent).not.toContain('alert(1)');
    expect(doc.querySelector('h1')?.textContent).toBe('"><script>alert(1)</script>');
    expect(doc.querySelector('img')).toBeNull();
  });
  it('rejects invalid ids and mismatched uploader folders', () => {
    expect(() => renderClipSharePage({ ...clip, id: '../escape' }, 'https://backend.example.test')).toThrow();
    expect(() => renderClipSharePage({ ...clip, storage_path: 'someone-else/video.mp4' }, 'https://backend.example.test')).toThrow();
  });
  it('streams a listed clip without sign-in and preserves byte ranges', async () => {
    const f = playbackFixture(clip); const response = await f.call();
    expect(response.status).toBe(206);
    expect(response.headers.get('content-type')).toBe('video/mp4');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.text()).toBe('video bytes');
    expect(f.fetchVideo).toHaveBeenCalledWith('https://storage.example.test/signed', { method: 'GET', headers: { Range: 'bytes=0-10' } });
  });
  it.each([null, { ...clip, storage_path: 'someone-else/video.mp4' }])('does not stream removed or mismatched clips', async row => {
    const f = playbackFixture(row); expect((await f.call()).status).toBe(404); expect(f.createSignedUrl).not.toHaveBeenCalled(); expect(f.fetchVideo).not.toHaveBeenCalled();
  });
  it('rejects malformed clip ids before fetching storage', async () => {
    const f = playbackFixture(clip); expect((await f.call('invalid')).status).toBe(400); expect(f.fetchVideo).not.toHaveBeenCalled();
  });
  it('copies the dedicated share address rather than the in-app viewer link', () => {
    const source = readFileSync('src/pages/Clips.tsx', 'utf8');
    const copyBody = source.slice(source.indexOf('async function copyLink'), source.indexOf('return <div className="flex min-h-screen flex-col">'));
    expect(copyBody).toContain('https://wardenhq.xyz${sharePath}');
    expect(copyBody).not.toContain('/clips?clip=');
  });
  it('keeps a clip share address resolvable in the app', () => {
    expect(readFileSync('src/App.tsx', 'utf8')).toContain('path="/clip-share/:clipId"');
  });
  it('leads visitors from the published share page to the clips viewer', () => {
    const html = renderClipSharePage(clip, 'https://backend.example.test');
    expect(html).toContain(`location.replace("/clips?clip=${id}");`);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(clip.title);
    expect(doc.querySelector('meta[property="og:video"]')?.getAttribute('content')).toBe(`https://backend.example.test/functions/v1/clip-playback-urls?clip=${id}`);
  });
  it('redirects the in-app clip share route to the clips viewer', () => {
    expect(readFileSync('src/pages/ClipShare.tsx', 'utf8')).toContain('navigate(`/clips?clip=${id}`, { replace: true })');
  });
  it('opens a shared clip that is outside the page’s most recent load', () => {
    const source = readFileSync('src/pages/Clips.tsx', 'utf8');
    expect(source).toContain('const selected = clips.find(clip => clip.id === requestedId) ?? directClip;');
    expect(source).toContain('.eq("id", requestedId).maybeSingle()');
  });
});
