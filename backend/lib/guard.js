// @ts-check
/**
 * Checks shared by the public forms: Turnstile, a salted IP hash, and a per-IP rate limit kept in D1.
 * The raw IP address is never stored.
 */
import { sha256Hex } from './http.js';

/** @param {string} token @param {string} ip @param {string | undefined} secret */
export async function turnstileOk(token, ip, secret) {
  if (!token || !secret) return false;
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    if (!res.ok) return false;
    const out = /** @type {{success?: boolean}} */ (await res.json());
    return out.success === true;
  } catch {
    return false;
  }
}

export const clientIp = (/** @type {Request} */ req) => req.headers.get('cf-connecting-ip') ?? '';
export const ipHash = (/** @type {Request} */ req, /** @type {string | undefined} */ salt) => sha256Hex(`${salt ?? ''}:${clientIp(req)}`);

/**
 * Count this request against a limit. Returns true when the caller is over it.
 * @param {D1Database} db @param {string} who salted IP hash @param {string} kind
 * @param {number} max requests allowed @param {number} minutes window
 */
export async function overLimit(db, who, kind, max, minutes) {
  const row = await db
    .prepare('SELECT COUNT(*) AS n FROM hits WHERE who = ? AND kind = ? AND at > datetime(?, ?)')
    .bind(who, kind, 'now', `-${minutes} minutes`)
    .first();
  if (Number(row?.n ?? 0) >= max) return true;
  await db.batch([
    db.prepare('INSERT INTO hits (who, kind) VALUES (?, ?)').bind(who, kind),
    // Keep the table small: drop entries older than a day.
    db.prepare("DELETE FROM hits WHERE at < datetime('now', '-1 day')"),
  ]);
  return false;
}

/** Lets a person check a complaint with its code and the last 4 digits of their number, without the number being stored in clear. */
export const checkHash = (/** @type {string} */ pepper, /** @type {string} */ code, /** @type {string} */ last4) => sha256Hex(`${pepper}|${code}|${last4}`);
