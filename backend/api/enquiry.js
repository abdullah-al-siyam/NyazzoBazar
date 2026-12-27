// @ts-check
/**
 * POST /api/enquiry - work offer from someone who wants to hire the firm.
 * Same defences as the contact form; fields follow shared/forms.js.
 */
import { json, fail, readJson, sameOrigin, str, newId } from '../lib/http.js';
import { turnstileOk, clientIp, ipHash, overLimit } from '../lib/guard.js';
import { enquiryFields, validate, dhakaToday } from '../../shared/forms.js';

/** @type {PagesFunction<{DB: D1Database, TURNSTILE_SECRET?: string, IP_SALT?: string}>} */
export const onRequestPost = async ({ request, env }) => {
  if (!sameOrigin(request)) return fail(403, 'forbidden');
  const b = await readJson(request, 16_384);
  if (!b) return fail(400, 'invalid request');
  if (str(b.website)) return json({ ok: true });
  if (!(await turnstileOk(str(b.token, 2048), clientIp(request), env.TURNSTILE_SECRET))) return fail(400, 'verification failed');
  const c = validate(enquiryFields, b);
  if (!c.ok) return fail(422, c.bad[0]);
  const v = c.v;
  const who = await ipHash(request, env.IP_SALT);
  if (await overLimit(env.DB, who, 'enquiry', 3, 10)) return fail(429, 'too many messages, try again later');
  await env.DB.prepare(
    'INSERT INTO enquiries (id, date, org, org_type, person, designation, phone, email, work, place, budget, start, tender_ref, details, reply, docs, lang, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(
      newId('e'),
      dhakaToday(),
      v.org,
      v.orgType,
      v.person,
      v.designation,
      v.phone,
      v.email,
      v.work,
      v.place,
      v.budget,
      v.start,
      v.tenderRef,
      v.details,
      v.reply,
      v.docs ? 1 : 0,
      b.lang === 'en' ? 'en' : 'bn',
      who,
    )
    .run();
  return json({ ok: true }, 201);
};
