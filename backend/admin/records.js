// @ts-check
/** Admin routes for notices, projects, messages, clients, videos and work offers. */
import { json, fail, readJson, newId } from '../lib/http.js';
import {
  noticeFromRow,
  projectFromRow,
  messageFromRow,
  clientFromRow,
  videoFromRow,
  enquiryFromRow,
  cleanNotice,
  cleanProject,
  cleanClient,
  cleanVideo,
  cleanUpdate,
} from '../lib/db.js';
import { statusFor, pct } from '../../shared/progress.js';

/** @typedef {{request: Request, env: any, db: D1Database, id?: string, sub?: string, sub2?: string, method: string}} Ctx */

const deleted = (/** @type {D1Result} */ r) => (r.meta.changes ? json(null, 204) : fail(404, 'not found'));
const updated = (/** @type {D1Result} */ r, /** @type {string} */ id) => (r.meta.changes ? json({ id }) : fail(404, 'not found'));

/**
 * A plain table edited through a clean() function: list, create, update, delete.
 * @param {{table: string, prefix: string, order: string, fromRow: (r: any) => any, clean: (b: any) => any, cols: string[], values: (v: any) => any[]}} t
 */
function crud(t) {
  return async (/** @type {Ctx} */ { request, db, id, method }) => {
    if (method === 'GET' && !id) {
      const r = await db.prepare(`SELECT * FROM ${t.table} ORDER BY ${t.order}`).all();
      return json((r.results ?? []).map(t.fromRow));
    }
    if ((method === 'POST' && !id) || (method === 'PUT' && id)) {
      const c = t.clean(await readJson(request));
      if (!c.ok) return fail(422, c.error);
      const vals = t.values(c.v);
      if (method === 'POST') {
        const nid = newId(t.prefix);
        await db
          .prepare(`INSERT INTO ${t.table} (id, ${t.cols.join(', ')}) VALUES (?, ${t.cols.map(() => '?').join(', ')})`)
          .bind(nid, ...vals)
          .run();
        return json({ id: nid }, 201);
      }
      const r = await db
        .prepare(`UPDATE ${t.table} SET ${t.cols.map((x) => `${x}=?`).join(', ')}, updated_at=datetime('now') WHERE id=?`)
        .bind(...vals, id)
        .run();
      return updated(r, /** @type {string} */ (id));
    }
    if (method === 'DELETE' && id) return deleted(await db.prepare(`DELETE FROM ${t.table} WHERE id=?`).bind(id).run());
    return fail(404, 'not found');
  };
}

const safeClean = (/** @type {(b: any) => any} */ fn) => (/** @type {any} */ b) => (b ? fn(b) : { ok: false, error: 'invalid request' });

export const notices = crud({
  table: 'notices',
  prefix: 'n',
  order: 'date DESC, created_at DESC',
  fromRow: noticeFromRow,
  clean: safeClean(cleanNotice),
  cols: ['date', 'category', 'ticker', 'highlight', 'title_bn', 'title_en', 'body_bn', 'body_en'],
  values: (v) => [v.date, v.category, v.ticker, v.highlight, v.title.bn, v.title.en, v.body.bn, v.body.en],
});

const projectCrud = crud({
  table: 'projects',
  prefix: 'p',
  order: 'sort ASC, created_at DESC',
  fromRow: projectFromRow,
  clean: safeClean(cleanProject),
  cols: [
    'category',
    'status',
    'year',
    'title_bn',
    'title_en',
    'client_bn',
    'client_en',
    'location_bn',
    'location_en',
    'value_bn',
    'value_en',
    'tender_bn',
    'tender_en',
    'start_date',
    'end_date',
    'plan_bn',
    'plan_en',
    'milestones',
    'budget',
  ],
  values: (v) => [
    v.category,
    v.status,
    v.year,
    v.title.bn,
    v.title.en,
    v.client.bn,
    v.client.en,
    v.location.bn,
    v.location.en,
    v.value.bn,
    v.value.en,
    v.tender.bn,
    v.tender.en,
    v.start,
    v.end,
    v.plan.bn,
    v.plan.en,
    v.milestones,
    v.budget,
  ],
});

/** Set a project's progress (and status) from its newest remaining update. */
async function followNewest(/** @type {D1Database} */ db, /** @type {string} */ pid) {
  const u = await db.prepare('SELECT progress FROM project_updates WHERE project_id=? ORDER BY date DESC, created_at DESC LIMIT 1').bind(pid).first();
  const p = await db.prepare('SELECT status FROM projects WHERE id=?').bind(pid).first();
  if (!u || !p) return;
  const progress = pct(u.progress);
  await db
    .prepare("UPDATE projects SET progress=?, status=?, updated_at=datetime('now') WHERE id=?")
    .bind(progress, statusFor(String(p.status), progress), pid)
    .run();
}

/**
 * Projects, with the private budget and every update for the admin.
 *   POST   /projects/:id/updates        add a dated progress update
 *   DELETE /projects/:id/updates/:uid   remove one
 */
export async function projects(/** @type {Ctx} */ ctx) {
  const { request, db, id, sub, sub2, method } = ctx;
  if (method === 'GET' && !id) {
    const [p, u] = await db.batch([
      db.prepare('SELECT * FROM projects ORDER BY sort ASC, created_at DESC'),
      db.prepare('SELECT * FROM project_updates ORDER BY date DESC, created_at DESC'),
    ]);
    return json((p.results ?? []).map((r) => projectFromRow(r, u.results ?? [], true)));
  }
  if (sub === 'updates' && id) {
    if (!(await db.prepare('SELECT id FROM projects WHERE id=?').bind(id).first())) return fail(404, 'not found');
    if (method === 'POST' && !sub2) {
      const c = cleanUpdate(await readJson(request));
      if (!c.ok) return fail(422, c.error);
      const uid = newId('u');
      await db
        .prepare('INSERT INTO project_updates (id, project_id, date, progress, note_bn, note_en) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(uid, id, c.v.date, c.v.progress, c.v.note.bn, c.v.note.en)
        .run();
      await followNewest(db, id);
      return json({ id: uid }, 201);
    }
    if (method === 'DELETE' && sub2) {
      const r = await db.prepare('DELETE FROM project_updates WHERE id=? AND project_id=?').bind(sub2, id).run();
      if (!r.meta.changes) return fail(404, 'not found');
      await followNewest(db, id);
      return json(null, 204);
    }
    return fail(404, 'not found');
  }
  if (sub) return fail(404, 'not found');
  if (method === 'DELETE' && id) await db.prepare('DELETE FROM project_updates WHERE project_id=?').bind(id).run();
  return projectCrud(ctx);
}

export const clients = crud({
  table: 'clients',
  prefix: 'c',
  order: 'created_at DESC',
  fromRow: clientFromRow,
  clean: safeClean(cleanClient),
  cols: ['name_bn', 'name_en', 'type', 'since', 'person', 'phone', 'email', 'address', 'note', 'public'],
  values: (v) => [v.name.bn, v.name.en, v.type, v.since, v.person, v.phone, v.email, v.address, v.note, v.public],
});

const videoCrud = crud({
  table: 'videos',
  prefix: 'v',
  order: 'date DESC, created_at DESC',
  fromRow: videoFromRow,
  clean: safeClean(cleanVideo),
  cols: ['title_bn', 'title_en', 'project', 'kind', 'src', 'date', 'published'],
  values: (v) => [v.title.bn, v.title.en, v.project, v.kind, v.src, v.date, v.published],
});

/** Videos: deleting a record also deletes its uploaded file. */
export async function videos(/** @type {Ctx} */ ctx) {
  if (ctx.method === 'DELETE' && ctx.id) {
    const row = await ctx.db.prepare('SELECT kind, src FROM videos WHERE id=?').bind(ctx.id).first();
    const res = await videoCrud(ctx);
    if (res.status === 204 && row?.kind === 'file' && ctx.env.MEDIA) await ctx.env.MEDIA.delete(String(row.src));
    return res;
  }
  return videoCrud(ctx);
}

/** Inbox tables: list, mark read or unread, delete. */
function inbox(/** @type {string} */ table, /** @type {string} */ cols, /** @type {(r: any) => any} */ fromRow) {
  return async (/** @type {Ctx} */ { request, db, id, method }) => {
    if (method === 'GET' && !id) {
      const r = await db.prepare(`SELECT ${cols} FROM ${table} ORDER BY created_at DESC LIMIT 500`).all();
      return json((r.results ?? []).map(fromRow));
    }
    if (method === 'PUT' && id) {
      const b = await readJson(request);
      if (!b) return fail(400, 'invalid request');
      return updated(
        await db
          .prepare(`UPDATE ${table} SET read=? WHERE id=?`)
          .bind(b.read ? 1 : 0, id)
          .run(),
        id,
      );
    }
    if (method === 'DELETE' && id) return deleted(await db.prepare(`DELETE FROM ${table} WHERE id=?`).bind(id).run());
    return fail(404, 'not found');
  };
}

export const messages = inbox('messages', 'id, date, name, org, phone, email, topic, message, read', messageFromRow);
export const enquiries = inbox(
  'enquiries',
  'id, date, org, org_type, person, designation, phone, email, work, place, budget, start, tender_ref, details, reply, docs, read',
  enquiryFromRow,
);
