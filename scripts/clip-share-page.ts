export const MAX_CLIP_SHARE_PAGES = 1000;
export const CLIP_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type ShareClip = { id: string; title: string; description: string; storage_path: string; user_id: string };
export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
export function renderClipSharePage(clip: ShareClip, backend: string, thumbnail?: string) {
  if (!CLIP_ID.test(clip.id) || clip.storage_path.split('/')[0] !== clip.user_id) throw new Error('Invalid listed clip');
  const url = `https://wardenhq.xyz/clip-share/${clip.id}.html`;
  const watch = `https://wardenhq.xyz/clips?clip=${clip.id}`;
  // The redirect stays origin-relative so the preview and the live site each
  // open their own clips viewer; the visible link keeps the public address.
  const watchHere = `/clips?clip=${clip.id}`;
  const video = `${backend}/functions/v1/clip-playback-urls?clip=${clip.id}`;
  const mime = clip.storage_path.endsWith('.webm') ? 'video/webm' : clip.storage_path.endsWith('.mov') ? 'video/quicktime' : 'video/mp4';
  const title = escapeHtml(clip.title);
  const description = escapeHtml(clip.description || 'Watch this community clip on Warden Network.');
  const imageTags = thumbnail ? `<meta property="og:image" content="${escapeHtml(thumbnail)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:image" content="${escapeHtml(thumbnail)}">` : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="warden-clip-id" content="${clip.id}"><title>${title} — Warden Network</title><meta name="description" content="${description}"><link rel="canonical" href="${url}"><meta property="og:site_name" content="Warden Network"><meta property="og:type" content="video.other"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${url}">${imageTags}<meta property="og:video" content="${escapeHtml(video)}"><meta property="og:video:secure_url" content="${escapeHtml(video)}"><meta property="og:video:type" content="${mime}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><style>body{margin:0;background:#071b20;color:#eefbfc;font:16px system-ui}main{max-width:960px;margin:auto;padding:40px 20px}a{color:#62d3e8}video{display:block;width:100%;max-height:70vh;background:#000;border-radius:12px}p{line-height:1.6;white-space:pre-wrap}h1{overflow-wrap:anywhere}header{color:#62d3e8;font-weight:700;letter-spacing:.08em}</style></head><body><script>location.replace(${JSON.stringify(watchHere)});</script><main><header>WARDEN NETWORK · COMMUNITY CLIP</header><h1>${title}</h1><video controls playsinline preload="metadata" ${thumbnail ? `poster="${escapeHtml(thumbnail)}"` : ''} src="${escapeHtml(video)}">Your browser does not support this video.</video><p>${description}</p><a href="${watch}">Watch on Warden Network · Comments and likes</a><p><small>If this clip has been removed, it can no longer play. <a href="https://wardenhq.xyz/clips">Browse community clips</a></small></p></main></body></html>`;
}
