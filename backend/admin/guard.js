// @ts-check
/** Every /api/admin/* request must carry a valid Cloudflare Access token for the admin e-mail. */
import { verifyAdmin } from '../lib/access.js';
import { fail, sameOrigin } from '../lib/http.js';

/** @type {PagesFunction<import('../lib/access.js').AccessEnv>} */
export const onRequest = async (ctx) => {
  const who = await verifyAdmin(ctx.request, ctx.env);
  if (!who) return fail(403, 'forbidden');
  if (ctx.request.method !== 'GET' && !sameOrigin(ctx.request)) return fail(403, 'forbidden');
  ctx.data.admin = who.email;
  return ctx.next();
};
