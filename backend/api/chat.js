// @ts-check
/**
 * Live Q&A chat for visitors.
 *   POST /api/chat/start  { name, phone, text, page, lang, token }  -> { id, key }
 *   POST /api/chat/send   { id, key, text }                         -> { seq }
 *   POST /api/chat/poll   { id, key, after }                        -> { status, messages }
 * The browser keeps `key` (random, 32 bytes); only its SHA-256 is stored, so a leaked database cannot
 * be used to read or write someone's chat. Starting a chat needs Turnstile; every IP may start 5 chats
 * an hour and send 30 messages per chat in 10 minutes.
 */
import { json, fail, readJson, sameOrigin, str, newId, sha256Hex } from '../lib/http.js';
import { turnstileOk, clientIp, ipHash, overLimit } from '../lib/guard.js';
import { validate } from '../../shared/forms.js';
import { chatStartFields, cleanChatText } from '../../shared/chat.js';

/** @typedef {{DB: D1Database, TURNSTILE_SECRET?: string, IP_SALT?: string}} Env */

const newKey = () => {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
};

/** The chat row if `key` belongs to it, else null. */
async function ownChat(/** @type {D1Database} */ db, /** @type {unknown} */ id, /** @type {unknown} */ key) {
  const cid = str(id, 40);
  const k = str(key, 80);
  if (!cid || k.length < 40) return null;
  const row = await db.prepare('SELECT id, key_hash, status FROM chats WHERE id=?').bind(cid).first();
  return row && row.key_hash === (await sha256Hex(k)) ? row : null;
}

/** @type {PagesFunction<Env>} */
export const onStart = async ({ request, env }) => {
  if (!sameOrigin(request)) return fail(403, 'forbidden');
  const b = await readJson(request, 8192);
  if (!b) return fail(400, 'invalid request');
  if (str(b.website)) return json({ id: 'x', key: 'x' });
  if (!(await turnstileOk(str(b.token, 2048), clientIp(request), env.TURNSTILE_SECRET))) return fail(400, 'verification failed');
  const c = validate(chatStartFields, b);
  if (!c.ok) return fail(422, c.bad[0]);
  const text = cleanChatText(b.text);
  if (!text) return fail(422, 'text');
  const who = await ipHash(request, env.IP_SALT);
  if (await overLimit(env.DB, who, 'chat', 5, 60)) return fail(429, 'too many chats, try again later');
  const id = newId('c');
  const key = newKey();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO chats (id, key_hash, name, phone, page, lang, unread_admin, ip_hash) VALUES (?, ?, ?, ?, ?, ?, 1, ?)').bind(
      id,
      await sha256Hex(key),
      c.v.name,
      c.v.phone,
      str(b.page, 120),
      b.lang === 'en' ? 'en' : 'bn',
      who,
    ),
    env.DB.prepare("INSERT INTO chat_messages (chat_id, sender, text) VALUES (?, 'visitor', ?)").bind(id, text),
  ]);
  return json({ id, key }, 201);
};

/** @type {PagesFunction<Env>} */
export const onSend = async ({ request, env }) => {
  if (!sameOrigin(request)) return fail(403, 'forbidden');
  const b = await readJson(request, 8192);
  if (!b) return fail(400, 'invalid request');
  const chat = await ownChat(env.DB, b.id, b.key);
  if (!chat) return fail(404, 'not found');
  if (chat.status !== 'open') return fail(409, 'closed');
  const text = cleanChatText(b.text);
  if (!text) return fail(422, 'text');
  if (await overLimit(env.DB, String(chat.id), 'chatmsg', 30, 10)) return fail(429, 'too many messages');
  const [ins] = await env.DB.batch([
    env.DB.prepare("INSERT INTO chat_messages (chat_id, sender, text) VALUES (?, 'visitor', ?)").bind(chat.id, text),
    env.DB.prepare("UPDATE chats SET unread_admin = unread_admin + 1, last_at = datetime('now') WHERE id=?").bind(chat.id),
  ]);
  return json({ seq: ins.meta.last_row_id }, 201);
};

/** @type {PagesFunction<Env>} */
export const onPoll = async ({ request, env }) => {
  if (!sameOrigin(request)) return fail(403, 'forbidden');
  const b = await readJson(request, 1024);
  if (!b) return fail(400, 'invalid request');
  const chat = await ownChat(env.DB, b.id, b.key);
  if (!chat) return fail(404, 'not found');
  const after = Math.max(0, Math.floor(Number(b.after) || 0));
  const r = await env.DB.prepare('SELECT seq, sender, text, at FROM chat_messages WHERE chat_id=? AND seq>? ORDER BY seq LIMIT 200').bind(chat.id, after).all();
  return json({ status: chat.status, messages: r.results ?? [] });
};
