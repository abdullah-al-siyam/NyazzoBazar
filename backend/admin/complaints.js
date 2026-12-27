// @ts-check
/** Admin routes for the complaint box. Personal details are decrypted here and only here. */
import { json, fail, readJson, str } from '../lib/http.js';
import { piiKey, seal, unseal } from '../lib/seal.js';
import { complaintStatus, dhakaToday } from '../../shared/forms.js';

/** @typedef {import('./records.js').Ctx} Ctx */

const STATUSES = Object.keys(complaintStatus);
const parseHistory = (/** @type {unknown} */ s) => {
  try {
    const h = JSON.parse(String(s ?? '[]'));
    return Array.isArray(h) ? h : [];
  } catch {
    return [];
  }
};

/** @param {CryptoKey} key @param {any} r */
async function fromRow(key, r) {
  let pii = {};
  let staffNote = '';
  try {
    pii = await unseal(key, r.pii);
    staffNote = r.staff ? await unseal(key, r.staff) : '';
  } catch {
    pii = { unreadable: true };
  }
  return {
    id: r.id,
    code: r.code,
    date: r.date,
    type: r.type,
    channel: r.channel,
    status: r.status,
    read: !!r.read,
    history: parseHistory(r.history),
    staffNote,
    ...pii,
  };
}

export async function complaints(/** @type {Ctx} */ { request, env, db, id, sub, method }) {
  const key = await piiKey(env);
  if (!key) return fail(500, 'PII_KEY is not set');

  if (method === 'GET' && !id) {
    const r = await db.prepare('SELECT * FROM complaints ORDER BY created_at DESC LIMIT 500').all();
    return json(await Promise.all((r.results ?? []).map((row) => fromRow(key, row))));
  }
  if (!id) return fail(404, 'not found');
  const row = await db.prepare('SELECT status, history FROM complaints WHERE id=?').bind(id).first();
  if (!row) return fail(404, 'not found');
  const history = parseHistory(row.history);

  // The admin has opened WhatsApp or SMS with the update: note the date on the latest entry.
  if (method === 'POST' && sub === 'notified') {
    const last = history.at(-1);
    if (last) last.notified = dhakaToday();
    await db.prepare('UPDATE complaints SET history=? WHERE id=?').bind(JSON.stringify(history), id).run();
    return json({ id });
  }
  if (method === 'PUT' && !sub) {
    const b = await readJson(request);
    if (!b) return fail(400, 'invalid request');
    const status = b.status === undefined ? String(row.status) : str(b.status, 20);
    if (!STATUSES.includes(status)) return fail(422, 'unknown status');
    const note = str(b.note, 300);
    const staffNote = str(b.staffNote, 1000);
    if (status !== row.status || note) history.push({ date: dhakaToday(), status, note, notified: '' });
    await db
      .prepare('UPDATE complaints SET status=?, history=?, staff=?, read=1 WHERE id=?')
      .bind(status, JSON.stringify(history), staffNote ? await seal(key, staffNote) : '', id)
      .run();
    return json({ id });
  }
  if (method === 'DELETE' && !sub) {
    await db.prepare('DELETE FROM complaints WHERE id=?').bind(id).run();
    return json(null, 204);
  }
  return fail(404, 'not found');
}
