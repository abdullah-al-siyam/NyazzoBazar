// @ts-check
/**
 * Admin side of the live chat.
 *   GET    /api/admin/chats              all chats, newest first, with the last message
 *   GET    /api/admin/chats/:id          one chat and all its messages (marks them read)
 *   POST   /api/admin/chats/:id/reply    { text }
 *   POST   /api/admin/chats/:id/close
 *   DELETE /api/admin/chats/:id
 */
import { json, fail, readJson } from '../lib/http.js';
import { cleanChatText } from '../../shared/chat.js';

/** @typedef {import('./records.js').Ctx} Ctx */

const summary = (/** @type {any} */ r) => ({
  id: r.id,
  name: r.name,
  phone: r.phone,
  page: r.page,
  lang: r.lang,
  status: r.status,
  unread: r.unread_admin,
  created: r.created_at,
  last: r.last_at,
  lastText: r.last_text ?? '',
  lastFrom: r.last_from ?? '',
});

export async function chats(/** @type {Ctx} */ { request, db, id, sub, method }) {
  if (method === 'GET' && !id) {
    const r = await db
      .prepare(
        `SELECT c.*, m.text AS last_text, m.sender AS last_from FROM chats c
         LEFT JOIN chat_messages m ON m.seq = (SELECT MAX(seq) FROM chat_messages WHERE chat_id = c.id)
         ORDER BY c.last_at DESC LIMIT 300`,
      )
      .all();
    return json((r.results ?? []).map(summary));
  }
  if (!id) return fail(404, 'not found');
  const row = await db.prepare('SELECT * FROM chats WHERE id=?').bind(id).first();
  if (!row) return fail(404, 'not found');
  if (method === 'GET' && !sub) {
    const [m] = await db.batch([
      db.prepare('SELECT seq, sender, text, at FROM chat_messages WHERE chat_id=? ORDER BY seq').bind(id),
      db.prepare('UPDATE chats SET unread_admin = 0 WHERE id=?').bind(id),
    ]);
    return json({ chat: { ...summary(row), unread: 0 }, messages: m.results ?? [] });
  }
  if (method === 'POST' && sub === 'reply') {
    const text = cleanChatText((await readJson(request, 8192))?.text);
    if (!text) return fail(422, 'text');
    if (row.status !== 'open') return fail(409, 'closed');
    await db.batch([
      db.prepare("INSERT INTO chat_messages (chat_id, sender, text) VALUES (?, 'admin', ?)").bind(id, text),
      db.prepare("UPDATE chats SET unread_admin = 0, last_at = datetime('now') WHERE id=?").bind(id),
    ]);
    return json({ id }, 201);
  }
  if (method === 'POST' && sub === 'close') {
    await db.prepare("UPDATE chats SET status='closed', unread_admin = 0 WHERE id=?").bind(id).run();
    return json({ id });
  }
  if (method === 'DELETE' && !sub) {
    await db.batch([db.prepare('DELETE FROM chat_messages WHERE chat_id=?').bind(id), db.prepare('DELETE FROM chats WHERE id=?').bind(id)]);
    return json(null, 204);
  }
  return fail(404, 'not found');
}
