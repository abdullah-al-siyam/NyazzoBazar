// @ts-check
/**
 * Admin API (already authenticated by _middleware.js).
 *   GET  /api/admin/me
 *   GET | POST            /api/admin/{notices|projects|clients|videos}
 *   PUT | DELETE          /api/admin/{notices|projects|clients|videos}/:id
 *   GET                   /api/admin/{messages|enquiries|complaints}
 *   PUT | DELETE          /api/admin/{messages|enquiries|complaints}/:id
 *   POST                  /api/admin/complaints/:id/notified
 *   POST | DELETE         /api/admin/projects/:id/updates[/:uid]
 *   POST                  /api/admin/media            (raw video file -> R2)
 *   GET | POST | DELETE   /api/admin/chats[/:id[/reply|close]]   (live chat, see chats.js)
 */
import { json, fail } from '../lib/http.js';
import * as admin from './records.js';
import { complaints } from './complaints.js';
import { media } from './media-upload.js';
import { chats } from './chats.js';

/** @type {Record<string, (ctx: import('./records.js').Ctx) => Promise<Response>>} */
const routes = { ...admin, complaints, media, chats };

/** @type {PagesFunction<{DB: D1Database, MEDIA?: R2Bucket, PII_KEY?: string}, 'path'>} */
export const onRequest = async ({ request, env, params, data }) => {
  const parts = /** @type {string[]} */ (Array.isArray(params.path) ? params.path : params.path ? [params.path] : []);
  const [col, id, sub, sub2, ...rest] = parts;
  if (rest.length || (sub2 && col !== 'projects')) return fail(404, 'not found');
  if (col === 'me' && request.method === 'GET' && !id) return json({ email: data.admin });
  const route = Object.hasOwn(routes, col) ? routes[col] : null;
  if (!route || (sub && !['complaints', 'projects', 'chats'].includes(col))) return fail(404, 'not found');
  try {
    return await route({ request, env, db: env.DB, id, sub, sub2, method: request.method });
  } catch {
    return fail(500, 'server error');
  }
};
