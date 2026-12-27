// @ts-check
/** GET /api/content - what the public website shows: notices, projects, published videos, client names. */
import { json, fail } from '../lib/http.js';
import { noticeFromRow, projectFromRow, videoFromRow } from '../lib/db.js';

/** @type {PagesFunction<{DB: D1Database}>} */
export const onRequestGet = async ({ env }) => {
  try {
    const [n, p, v, c, u] = await env.DB.batch([
      env.DB.prepare('SELECT * FROM notices ORDER BY date DESC, created_at DESC LIMIT 100'),
      env.DB.prepare('SELECT * FROM projects ORDER BY sort ASC, created_at DESC LIMIT 100'),
      env.DB.prepare('SELECT * FROM videos WHERE published = 1 ORDER BY date DESC, created_at DESC LIMIT 60'),
      // Only the name, type and year of clients marked "show on website". Contacts and notes stay private.
      env.DB.prepare('SELECT id, name_bn, name_en, type, since FROM clients WHERE public = 1 ORDER BY since DESC, created_at DESC LIMIT 100'),
      env.DB.prepare('SELECT * FROM project_updates ORDER BY date DESC, created_at DESC LIMIT 1000'),
    ]);
    return json(
      {
        notices: (n.results ?? []).map(noticeFromRow),
        // Without the budget: that stays in the admin panel.
        projects: (p.results ?? []).map((r) => projectFromRow(r, u.results ?? [], false)),
        videos: (v.results ?? []).map((r) => ({ ...videoFromRow(r), published: undefined })),
        clients: (c.results ?? []).map((/** @type {any} */ r) => ({ id: r.id, name: { bn: r.name_bn, en: r.name_en }, type: r.type, since: r.since })),
      },
      200,
      { 'cache-control': 'public, max-age=60' },
    );
  } catch {
    return fail(500, 'content unavailable');
  }
};
