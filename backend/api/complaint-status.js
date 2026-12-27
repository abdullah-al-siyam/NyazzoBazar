// @ts-check
/**
 * POST /api/complaint/status - { code, last4 } -> status and public updates of one complaint.
 * Never returns personal details. A wrong code and a wrong number get the same answer, and each IP
 * may try 10 times in 10 minutes, so codes cannot be guessed.
 */
import { json, fail, readJson, sameOrigin, str } from '../lib/http.js';
import { ipHash, overLimit, checkHash } from '../lib/guard.js';
import { CODE_RE, normCode, toAscii } from '../../shared/forms.js';

/** Compare two hex strings without stopping at the first difference. */
function same(/** @type {string} */ a, /** @type {string} */ b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** @type {PagesFunction<{DB: D1Database, IP_SALT?: string}>} */
export const onRequestPost = async ({ request, env }) => {
  if (!sameOrigin(request)) return fail(403, 'forbidden');
  if (!env.IP_SALT) return fail(503, 'not set up');
  const b = await readJson(request, 1024);
  if (!b) return fail(400, 'invalid request');
  const code = normCode(str(b.code, 20));
  const last4 = toAscii(str(b.last4, 8)).replace(/\D/g, '');
  if (!CODE_RE.test(code) || last4.length !== 4) return fail(422, 'code');
  if (await overLimit(env.DB, await ipHash(request, env.IP_SALT), 'track', 10, 10)) return fail(429, 'too many tries');
  const row = await env.DB.prepare('SELECT code, date, status, history, check_hash FROM complaints WHERE code=?').bind(code).first();
  const expected = await checkHash(env.IP_SALT, code, last4);
  if (!row || !same(String(row.check_hash), expected)) return fail(404, 'not found');
  let history = [];
  try {
    history = JSON.parse(String(row.history)).map((/** @type {any} */ h) => ({ date: h.date, status: h.status, note: h.note ?? '' }));
  } catch {
    history = [];
  }
  return json({ code: row.code, date: row.date, status: row.status, history });
};
