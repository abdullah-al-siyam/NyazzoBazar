// @ts-check
/**
 * POST /api/contact - contact form.
 * Defences: same-origin check, size cap, honeypot, Cloudflare Turnstile, per-IP rate limit
 * (3 messages per 10 minutes, IP stored only as a salted hash), strict field validation.
 */
import { json, fail, readJson, sameOrigin, str, newId, sha256Hex } from '../lib/http.js';
import { turnstileOk } from '../lib/guard.js';

/** @typedef {{DB: D1Database, TURNSTILE_SECRET: string, IP_SALT: string}} Env */

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });

/** @type {PagesFunction<Env>} */
export const onRequestPost = async ({ request, env }) => {
  if (!sameOrigin(request)) return fail(403, 'forbidden');
  const b = await readJson(request, 8_192);
  if (!b) return fail(400, 'invalid request');
  if (str(b.website)) return json({ ok: true }); // honeypot: quietly drop bots

  const ip = request.headers.get('cf-connecting-ip') ?? '';
  if (!(await turnstileOk(str(b.token, 2048), ip, env.TURNSTILE_SECRET))) return fail(400, 'verification failed');

  const msg = {
    name: str(b.name, 80),
    org: str(b.org, 120),
    phone: str(b.phone, 16)
      .replace(/[\s-]/g, '')
      .replace(/^\+?88/, ''),
    email: str(b.email, 120).toLowerCase(),
    topic: str(b.topic, 60),
    message: str(b.message, 2000),
    lang: b.lang === 'en' ? 'en' : 'bn',
  };
  if (msg.name.length < 2) return fail(422, 'name');
  if (!/^01\d{9}$/.test(msg.phone)) return fail(422, 'phone');
  if (msg.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(msg.email)) return fail(422, 'email');
  if (msg.message.length < 10) return fail(422, 'message');

  const ipHash = await sha256Hex(`${env.IP_SALT ?? ''}:${ip}`);
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM messages WHERE ip_hash = ? AND created_at > datetime('now', '-10 minutes')")
    .bind(ipHash)
    .first();
  if (Number(recent?.n ?? 0) >= 3) return fail(429, 'too many messages, try again later');

  await env.DB.prepare('INSERT INTO messages (id, date, name, org, phone, email, topic, message, lang, read, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)')
    .bind(newId('m'), today(), msg.name, msg.org, msg.phone, msg.email, msg.topic, msg.message, msg.lang, ipHash)
    .run();
  return json({ ok: true }, 201);
};
