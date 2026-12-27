// @ts-check
/* global FixedLengthStream */
/**
 * Admin upload of a work video to the R2 bucket. The body is the raw file (no multipart), so the
 * Worker streams it straight into R2 without holding it in memory.
 */
import { json, fail } from '../lib/http.js';

/** @typedef {import('./records.js').Ctx} Ctx */

export const MAX_UPLOAD = 95 * 1024 * 1024; // the Free plan accepts request bodies up to 100 MB
const TYPES = /** @type {Record<string, string>} */ ({ 'video/mp4': 'mp4', 'video/webm': 'webm' });

export async function media(/** @type {Ctx} */ { request, env, method, id }) {
  if (method !== 'POST' || id) return fail(404, 'not found');
  if (!env.MEDIA) return fail(500, 'MEDIA bucket is not bound');
  const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const ext = TYPES[type];
  if (!ext) return fail(415, 'only MP4 or WebM video');
  const len = Number(request.headers.get('content-length') ?? '0');
  if (!len) return fail(411, 'size is required');
  if (len > MAX_UPLOAD) return fail(413, 'file is larger than 95 MB');
  if (!request.body) return fail(400, 'empty');
  const rand = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
  const key = `v/${rand}.${ext}`;
  // R2 needs a stream of known length. FixedLengthStream (Workers runtime) also stops a body that is
  // longer than its stated size. Outside Workers (local tests) the small body is read whole instead.
  const body = typeof FixedLengthStream === 'function' ? request.body.pipeThrough(new FixedLengthStream(len)) : await request.arrayBuffer();
  await env.MEDIA.put(key, body, { httpMetadata: { contentType: type } });
  return json({ key }, 201);
}
