// Writes backend/database/seed.sql from the sample content, so the live site starts with the same demo data.
// Delete or edit the samples from the admin panel once real content exists.
import { writeFile } from 'node:fs/promises';
import { seedNotices, seedProjects, seedClients } from '../shared/content.js';

const q = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const lines = ['DELETE FROM notices;', 'DELETE FROM projects;', 'DELETE FROM project_updates;', 'DELETE FROM clients;'];
for (const n of seedNotices)
  lines.push(
    `INSERT INTO notices (id, date, category, ticker, highlight, title_bn, title_en, body_bn, body_en) VALUES (${[n.id, n.date, n.category, n.ticker ? 1 : 0, n.highlight ? 1 : 0, n.title.bn, n.title.en, n.body.bn, n.body.en].map(q).join(', ')});`,
  );
seedProjects.forEach((p, i) => {
  const cols =
    'id, category, status, year, title_bn, title_en, client_bn, client_en, location_bn, location_en, value_bn, value_en, tender_bn, tender_en, start_date, end_date, plan_bn, plan_en, progress, milestones, budget, sort';
  const vals = [
    p.id,
    p.category,
    p.status,
    p.year,
    p.title.bn,
    p.title.en,
    p.client.bn,
    p.client.en,
    p.location.bn,
    p.location.en,
    p.value.bn,
    p.value.en,
    p.tender?.bn ?? '',
    p.tender?.en ?? '',
    p.start ?? '',
    p.end ?? '',
    p.plan?.bn ?? '',
    p.plan?.en ?? '',
    p.progress ?? 0,
    JSON.stringify(p.milestones ?? []),
    JSON.stringify(p.budget ?? {}),
    i,
  ];
  lines.push(`INSERT INTO projects (${cols}) VALUES (${vals.map(q).join(', ')});`);
  for (const u of p.updates ?? [])
    lines.push(
      `INSERT INTO project_updates (id, project_id, date, progress, note_bn, note_en) VALUES (${[u.id, p.id, u.date, u.progress, u.note.bn, u.note.en].map(q).join(', ')});`,
    );
});
for (const c of seedClients)
  lines.push(
    `INSERT INTO clients (id, name_bn, name_en, type, since, public) VALUES (${[c.id, c.name.bn, c.name.en, c.type, c.since, c.public ? 1 : 0].map(q).join(', ')});`,
  );
await writeFile(new URL('../backend/database/seed.sql', import.meta.url), lines.join('\n') + '\n');
console.log(`backend/database/seed.sql: ${seedNotices.length} notices, ${seedProjects.length} projects, ${seedClients.length} clients`);
