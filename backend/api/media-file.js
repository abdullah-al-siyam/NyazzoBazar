// @ts-check
/**
 * GET /media/v/<random>.mp4 - work videos from the R2 bucket, with byte ranges so the player can seek.
 * Only keys made by the upload route are served; file names are random, so they can be cached forever.
 */
import { MEDIA_KEY } from '../lib/db.js';

/** @type {PagesFunction<{MEDIA?: R2Bucket}, 'key'>} */
export const onRequestGet = async ({ request, env, params }) => {
  const key = (Array.isArray(params.key) ? params.key : [params.key]).join('/');
  if (!env.MEDIA || !MEDIA_KEY.test(key)) return new Response('Not found', { status: 404 });
  const range = request.headers.get('range');
  /** @type {R2Range | undefined} */
  let r;
  const m = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (m && (m[1] || m[2])) r = m[1] ? { offset: Number(m[1]), ...(m[2] ? { length: Number(m[2]) - Number(m[1]) + 1 } : {}) } : { suffix: Number(m[2]) };
  const obj = await env.MEDIA.get(key, r ? { range: r } : {});
  if (!obj || !('body' in obj)) return new Response('Not found', { status: 404 });
  const headers = new Headers({
    'content-type': obj.httpMetadata?.contentType ?? 'video/mp4',
    'cache-control': 'public, max-age=31536000, immutable',
    'accept-ranges': 'bytes',
    'x-content-type-options': 'nosniff',
    'content-disposition': 'inline',
    etag: obj.httpEtag,
  });
  if (r && obj.range) {
    const or = /** @type {any} */ (obj.range);
    const start = 'suffix' in or ? obj.size - or.suffix : (or.offset ?? 0);
    const len = 'suffix' in or ? or.suffix : (or.length ?? obj.size - start);
    headers.set('content-range', `bytes ${start}-${start + len - 1}/${obj.size}`);
    headers.set('content-length', String(len));
    return new Response(obj.body, { status: 206, headers });
  }
  headers.set('content-length', String(obj.size));
  return new Response(obj.body, { status: 200, headers });
};
