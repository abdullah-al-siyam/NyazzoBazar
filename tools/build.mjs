// Static site build. No framework: plain templates -> plain HTML, CSS and ES modules.
//   node tools/build.mjs          -> dist/       (live site for Cloudflare Pages)
//   node tools/build.mjs --demo   -> dist-demo/  (offline prototype: browser storage, no server)
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, writeFile, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { site } from '../shared/config.js';
import { pages } from '../shared/i18n.js';
import { seedNotices, seedProjects, seedClients, seedVideos } from '../shared/content.js';
import { page } from '../frontend/pages/layout.js';
import * as P from '../frontend/pages/pages.js';
import * as F from '../frontend/pages/forms-pages.js';
import { adminPage } from '../frontend/pages/admin-page.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const mode = process.argv.includes('--demo') ? 'demo' : 'live';
const OUT = join(ROOT, mode === 'demo' ? 'dist-demo' : 'dist');
const sha = (s) => createHash('sha256').update(s).digest('hex');

/** @type {Record<string, (c: any, d: any) => {title: string, desc: string, body: string}>} */
const render = {
  home: P.home,
  about: P.about,
  services: P.servicesPage,
  projects: P.projects,
  capacity: P.capacity,
  team: P.teamPage,
  compliance: P.compliance,
  clients: P.clients,
  notices: P.notices,
  careers: P.careers,
  contact: P.contact,
  calendar: P.calendar,
  hire: F.hire,
  videos: F.videos,
  complaint: F.complaint,
  project: F.project,
};
const data = { notices: seedNotices, projects: seedProjects, clients: seedClients, videos: seedVideos };

async function write(rel, content) {
  const f = join(OUT, rel);
  await mkdir(dirname(f), { recursive: true });
  await writeFile(f, content);
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

// Assets first, so their hashes can version the links.
// Built site:  assets/css (styles)  assets/img (images)  assets/fonts  assets/app (browser code)  shared/ (code
// used by both browser and server). assets/app/*.js imports ../../shared/*.js, the same path as in the source.
await cp(join(ROOT, 'frontend/styles'), join(OUT, 'assets/css'), { recursive: true });
await cp(join(ROOT, 'frontend/images'), join(OUT, 'assets/img'), { recursive: true });
await cp(join(ROOT, 'frontend/app'), join(OUT, 'assets/app'), { recursive: true });
await cp(join(ROOT, 'shared'), join(OUT, 'shared'), { recursive: true });
await mkdir(join(OUT, 'assets/fonts'), { recursive: true });
// Fonts are kept in frontend/fonts/ with their licences: Nikosh and SolaimanLipi for Bangla,
// Kalpurush (unmodified) as the last shipped fallback for English letters after Arial and Helvetica.
for (const f of ['nikosh.woff2', 'solaimanlipi-400.woff2', 'solaimanlipi-700.woff2', 'kalpurush.ttf', 'OFL-kalpurush.txt', 'LICENSES.md'])
  await cp(join(ROOT, 'frontend/fonts', f), join(OUT, 'assets/fonts', f));

const ver = sha((await readFile(join(OUT, 'assets/css/site.css'), 'utf8')) + (await readFile(join(OUT, 'assets/app/site.js'), 'utf8'))).slice(0, 10);
const versioned = (html) => html.replace(/(assets\/(?:css|app)\/[\w-]+\.(?:css|js))"/g, `$1?v=${ver}"`);
// Live site: link to clean addresses (/about, not /about.html). Cloudflare Pages answers *.html with a redirect,
// so this saves a round trip on every click. The demo keeps file names because it runs from plain files.
const cleanLinks = (html) =>
  mode === 'live'
    ? html.replace(/href="([^":?#]*?)([\w-]+)\.html([?#][^"]*)?"/g, (_, dir, name, rest = '') => {
        const to = name === 'index' ? dir || './' : `${dir}${name}`;
        return `href="${to}${rest}"`;
      })
    : html;

// Public pages in both languages.
for (const lang of ['bn', 'en']) {
  const dir = lang === 'bn' ? '' : 'en/';
  const root = lang === 'bn' ? '' : '../';
  for (const p of pages) {
    const c = { lang, page: p.id, root, mode };
    let html = page(c, { ...render[p.id](c, data), notices: seedNotices });
    if (mode === 'demo' && p.id === 'contact') html = html.replace('</body>', `<script type="module" src="${root}assets/app/hot.js"></script>\n</body>`);
    await write(dir + p.file, cleanLinks(versioned(html)));
  }
  const pc = { lang, page: 'privacy', file: 'privacy.html', root, mode };
  await write(`${dir}privacy.html`, cleanLinks(versioned(page(pc, { ...P.privacy(pc), notices: seedNotices }))));
}

// 404 is served at any depth, so it uses absolute paths on the live site.
{
  const c = { lang: 'bn', page: '404', file: '404.html', root: mode === 'live' ? '/' : '', mode };
  await write('404.html', cleanLinks(versioned(page(c, { ...P.notFound(c), notices: seedNotices }))));
}

// Admin (one role only). The demo build stores a hash of the admin e-mail, never the address.
const adminEmail = (process.env.DEMO_ADMIN_EMAIL ?? 'nyajjobazaradmin@gmail.com').trim().toLowerCase();
await write(
  'admin/index.html',
  cleanLinks(versioned(adminPage(mode, sha(adminEmail)))).replace(/(assets\/css\/admin\.css|assets\/app\/admin\.js)"/g, `$1?v=${ver}"`),
);

// Root files.
await cp(join(ROOT, 'frontend/public'), OUT, { recursive: true });
if (mode === 'demo') {
  await rm(join(OUT, '_headers'), { force: true });
  await rm(join(OUT, 'robots.txt'), { force: true });
} else {
  await rm(join(OUT, 'assets/app/hot.js'), { force: true });
  const urls = pages
    .filter((p) => !p.hidden)
    .flatMap((p) => {
      const clean = p.file === 'index.html' ? '' : p.file.replace('.html', '');
      return [`${site.domain}/${clean}`, `${site.domain}/en/${clean}`];
    });
  await write(
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`,
  );
}

const count = async (d) => (await readdir(d, { recursive: true })).length;
console.log(`Built ${mode} site -> ${OUT.replace(ROOT + '/', '')} (${await count(OUT)} files, assets v=${ver})`);
