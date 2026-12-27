// @ts-check
/**
 * POST /api/complaint - complaint box.
 * Defences: same-origin, size cap, honeypot, Turnstile, 3 complaints per IP per hour, the shared field
 * rules (shared/forms.js). Personal details and the complaint text are stored encrypted; the
 * reply holds only the random tracking number.
 */
import { json, fail, readJson, sameOrigin, str, newId } from '../lib/http.js';
import { turnstileOk, clientIp, ipHash, overLimit, checkHash } from '../lib/guard.js';
import { piiKey, seal } from '../lib/seal.js';
import { complaintFields, validate, newTrackingCode, dhakaToday } from '../../shared/forms.js';

/** @typedef {{DB: D1Database, TURNSTILE_SECRET?: string, IP_SALT?: string, PII_KEY?: string}} Env */

/** @type {PagesFunction<Env>} */
export const onRequestPost = async ({ request, env }) => {
  if (!sameOrigin(request)) return fail(403, 'forbidden');
  const key = await piiKey(env);
  if (!key || !env.IP_SALT) return fail(503, 'complaints are not set up yet');
  const b = await readJson(request, 16_384);
  if (!b) return fail(400, 'invalid request');
  if (str(b.website)) return json({ code: 'NB-XXXXXXXX' }); // honeypot: bots get a fake answer
  if (!(await turnstileOk(str(b.token, 2048), clientIp(request), env.TURNSTILE_SECRET))) return fail(400, 'verification failed');

  const c = validate(complaintFields, b);
  if (!c.ok) return fail(422, c.bad[0]);
  const v = c.v;
  const who = await ipHash(request, env.IP_SALT);
  if (await overLimit(env.DB, who, 'complaint', 3, 60)) return fail(429, 'too many complaints, try again later');

  const pii = await seal(key, {
    name: v.name,
    phone: v.phone,
    email: v.email,
    address: v.address,
    accused: v.accused,
    role: v.role,
    site: v.site,
    when: v.when,
    details: v.details,
    lang: b.lang === 'en' ? 'en' : 'bn',
  });
  const date = dhakaToday();
  const history = JSON.stringify([{ date, status: 'received', note: '', notified: '' }]);
  // Codes are random; on the rare clash with an existing one, draw again.
  for (let i = 0; i < 5; i++) {
    const code = newTrackingCode();
    try {
      await env.DB.prepare(
        'INSERT INTO complaints (id, code, date, type, channel, status, check_hash, pii, history, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
        .bind(newId('k'), code, date, v.type, v.channel, 'received', await checkHash(env.IP_SALT, code, v.phone.slice(-4)), pii, history, who)
        .run();
      return json({ code }, 201);
    } catch (e) {
      if (!String(e).includes('UNIQUE')) return fail(500, 'could not save');
    }
  }
  return fail(500, 'could not save');
};
