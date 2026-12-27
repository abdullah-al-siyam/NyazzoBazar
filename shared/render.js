// @ts-check
/**
 * Render helpers shared by the build (static HTML) and the browser (live updates from the
 * admin panel). Every value is escaped: content typed in the admin panel is text, never markup.
 */
import { pages, fmtDate, ui, num } from './i18n.js';
import { projectStatus, noticeCategories, services } from './content.js';
import { icon, art } from './icons.js';
import { orgTypes } from './forms.js';
import { milestoneStates, daysLeft, pct } from './progress.js';

/** @typedef {'bn'|'en'} Lang */
/** @typedef {{lang: Lang, page: string, root: string, mode: 'live'|'demo'}} Ctx */

export const esc = (/** @type {unknown} */ v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

/** Text in the chosen language, falling back to the other one if a field was left empty. */
export const tx = (/** @type {any} */ o, /** @type {Lang} */ lang) => (o ? o[lang] || o[lang === 'bn' ? 'en' : 'bn'] || '' : '');

/** Link to a page in the same language, relative to the current page. */
export function href(/** @type {Ctx} */ c, /** @type {string} */ id) {
  const p = pages.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown page ${id}`);
  // The live site (Cloudflare Pages) serves clean addresses: /about, not /about.html, which would cost a redirect.
  const file = c.mode === 'live' ? p.file.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '') : p.file;
  return (c.lang === 'en' ? `${c.root}en/` : c.root) + (file || (c.root ? '' : './'));
}

export function tickerItem(/** @type {Ctx} */ c, /** @type {any} */ n) {
  return `<li><a href="${href(c, 'notices')}#${esc(n.id)}"><time datetime="${esc(n.date)}">${esc(fmtDate(n.date, c.lang))}</time>${esc(tx(n.title, c.lang))}</a></li>`;
}

/** Link to one project's page. */
export const projectHref = (/** @type {Ctx} */ c, /** @type {string} */ id) => `${href(c, 'project')}?id=${encodeURIComponent(id)}`;

/** Accessible progress bar (a real <progress>, so no inline styles are needed under the CSP). */
export function progressBar(/** @type {Ctx} */ c, /** @type {number} */ value, /** @type {string} */ label) {
  const v = pct(value);
  return `<div class="pg"><progress max="100" value="${v}" aria-label="${esc(label)}">${v}%</progress><b>${num(v, c.lang)}%</b></div>`;
}

/** Project card. `videos` is how many published videos show this project. */
export function projectCard(/** @type {Ctx} */ c, /** @type {any} */ p, videos = 0) {
  const t = ui[c.lang];
  const svc = services.find((s) => s.id === p.category);
  const st = /** @type {any} */ (projectStatus)[p.status] ?? projectStatus.ongoing;
  return `<article class="pcard" data-cat="${esc(p.category)}">
  <div class="pimg">${art(p.category, esc(p.id))}<span class="tag st-${esc(p.status)}">${esc(st[c.lang])}</span></div>
  <div class="pbody">
    <p class="pcat">${icon(svc?.icon ?? 'building')}${esc(svc ? svc.title[c.lang] : '')}</p>
    <h3><a href="${projectHref(c, p.id)}">${esc(tx(p.title, c.lang))}</a></h3>
    ${p.status === 'planned' && !p.progress ? '' : progressBar(c, p.progress ?? (p.status === 'done' ? 100 : 0), c.lang === 'bn' ? 'কাজের অগ্রগতি' : 'Work progress')}
    <dl class="pmeta">
      <div><dt>${t.client}</dt><dd>${esc(tx(p.client, c.lang))}</dd></div>
      <div><dt>${t.location}</dt><dd>${esc(tx(p.location, c.lang))}</dd></div>
      <div><dt>${t.value}</dt><dd>${esc(tx(p.value, c.lang))}</dd></div>
    </dl>
 <p class="plinks"><a class="pmore" href="${projectHref(c, p.id)}">${icon('chevron')}${c.lang === 'bn' ? 'বিস্তারিত ও অগ্রগতি' : 'Details and progress'}</a>
    ${videos ? `<a class="pvid" href="${href(c, 'videos')}#p-${esc(p.id)}">${icon('play')}${c.lang === 'bn' ? 'কাজের ভিডিও দেখুন' : 'Watch the work'}</a>` : ''}</p>
  </div>
</article>`;
}

const catIcon = { general: 'bell', tender: 'doc', job: 'briefcase', supply: 'hammer' };

export function noticeItem(/** @type {Ctx} */ c, /** @type {any} */ n) {
  const cat = /** @type {any} */ (noticeCategories)[n.category] ?? noticeCategories.general;
  return `<article class="notice" id="${esc(n.id)}" data-cat="${esc(n.category)}">
  <div class="ndate"><time datetime="${esc(n.date)}">${esc(fmtDate(n.date, c.lang))}</time><span class="ncat">${icon(/** @type {any} */ (catIcon)[n.category] ?? 'bell')}${esc(cat[c.lang])}</span></div>
  <div><h3>${esc(tx(n.title, c.lang))}</h3><p>${esc(tx(n.body, c.lang))}</p></div>
</article>`;
}

export function highlightCard(/** @type {Ctx} */ c, /** @type {any} */ n) {
  const cat = /** @type {any} */ (noticeCategories)[n.category] ?? noticeCategories.general;
  return `<a class="hl" href="${href(c, 'notices')}#${esc(n.id)}">
  <span class="hl-c">${icon(/** @type {any} */ (catIcon)[n.category] ?? 'bell')}${esc(cat[c.lang])}</span>
  <h3>${esc(tx(n.title, c.lang))}</h3>
  <p>${esc(tx(n.body, c.lang))}</p>
  <time datetime="${esc(n.date)}">${esc(fmtDate(n.date, c.lang))}</time>
</a>`;
}

/** Newest first. */
export const byDate = (/** @type {any} */ a, /** @type {any} */ b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

/**
 * Video card. The link works on its own (YouTube page or the file); on the live site the browser
 * swaps it for a player only when clicked, so nothing loads from YouTube until the visitor asks.
 */
export function videoCard(/** @type {Ctx} */ c, /** @type {any} */ v, /** @type {any[]} */ projects) {
  const p = projects.find((x) => x.id === v.project);
  const url = v.kind === 'file' ? `${c.root}media/${encodeURI(v.src)}` : `https://www.youtube.com/watch?v=${encodeURIComponent(v.src)}`;
  const ext = v.kind === 'youtube' ? ' target="_blank" rel="noopener noreferrer"' : '';
  const label = c.lang === 'bn' ? 'ভিডিও চালান' : 'Play video';
  return `<article class="vcard"${p ? ` data-project="p-${esc(p.id)}"` : ''}>
  <div class="vplay">${art(p?.category ?? 'building', `vd${esc(v.id)}`)}<a class="vbtn" href="${esc(url)}" data-kind="${esc(v.kind)}" data-src="${esc(v.src)}"${ext}>${icon('play')}<span>${label}</span></a></div>
  <div class="vbody"><h3>${esc(tx(v.title, c.lang))}</h3><p class="vmeta">${p ? `<span>${esc(tx(p.title, c.lang))}</span>` : ''}<time datetime="${esc(v.date)}">${esc(fmtDate(v.date, c.lang))}</time></p></div>
</article>`;
}

/** One client name for the public list (contacts and notes are never sent to the website). */
export function clientItem(/** @type {Ctx} */ c, /** @type {any} */ cl) {
  const type = orgTypes.find(([k]) => k === cl.type)?.[1];
  const since = cl.since ? (c.lang === 'bn' ? `${String(cl.since).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])} থেকে` : `since ${cl.since}`) : '';
  return `<li>${icon('building')}<div><b>${esc(tx(cl.name, c.lang))}</b><span>${esc(type ? type[c.lang] : '')}${since ? `<em>${esc(since)}</em>` : ''}</span></div></li>`;
}

/** Newest update first. */
const latest = (/** @type {any} */ p) => [...(p.updates ?? [])].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

/** Compact card for the home page: an ongoing project, its progress and its latest update. */
export function liveCard(/** @type {Ctx} */ c, /** @type {any} */ p) {
  const bn = c.lang === 'bn';
  const u = latest(p)[0];
  return `<a class="live-card" href="${projectHref(c, p.id)}">
  <span class="lc-top"><span class="dot" aria-hidden="true"></span>${bn ? 'চলমান' : 'Ongoing'}<span>${esc(tx(p.location, c.lang))}</span></span>
  <h3>${esc(tx(p.title, c.lang))}</h3>
  ${progressBar(c, p.progress ?? 0, bn ? 'কাজের অগ্রগতি' : 'Work progress')}
  ${u ? `<p class="lc-up"><time datetime="${esc(u.date)}">${esc(fmtDate(u.date, c.lang))}</time>${esc(tx(u.note, c.lang))}</p>` : ''}
  <span class="lc-more">${bn ? 'বিস্তারিত দেখুন' : 'See details'}${icon('chevron')}</span>
</a>`;
}

/**
 * The project page body: progress, dates, plan, milestones and the dated update log.
 * Never shows the budget (the API and the demo store remove it before it gets here).
 * @param {Ctx} c @param {any} p @param {number} videos @param {string} today YYYY-MM-DD
 */
export function projectDetail(c, p, videos, today) {
  const bn = c.lang === 'bn';
  const t = ui[c.lang];
  const svc = services.find((s) => s.id === p.category);
  const st = /** @type {any} */ (projectStatus)[p.status] ?? projectStatus.ongoing;
  const ups = latest(p);
  const left = p.status === 'done' ? null : daysLeft(p.end, today);
  const fact = (/** @type {string} */ k, /** @type {string} */ v) => (v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '');
  const ms = (p.milestones ?? [])
    .map(
      (/** @type {any} */ m) =>
        `<li class="ms-${esc(m.state)}"><span class="msi" aria-hidden="true">${icon(m.state === 'done' ? 'check' : m.state === 'doing' ? 'clock' : 'chevron')}</span><span>${esc(tx(m.title, c.lang))}</span><em>${esc((milestoneStates[m.state] ?? milestoneStates.todo)[c.lang])}</em></li>`,
    )
    .join('');
  const log = ups
    .map(
      (/** @type {any} */ u) =>
        `<li><time datetime="${esc(u.date)}">${esc(fmtDate(u.date, c.lang))}</time><b>${num(pct(u.progress), c.lang)}%</b><p>${esc(tx(u.note, c.lang))}</p></li>`,
    )
    .join('');
  return `<nav class="crumb" aria-label="${bn ? 'অবস্থান' : 'Breadcrumb'}"><a href="${href(c, 'projects')}">${bn ? 'প্রকল্প' : 'Projects'}</a>${icon('chevron')}<span>${esc(tx(p.title, c.lang))}</span></nav>
<div class="pd-head">
  <p class="pcat">${icon(svc?.icon ?? 'building')}${esc(svc ? svc.title[c.lang] : '')}<span class="tag st-${esc(p.status)}">${esc(st[c.lang])}</span></p>
  <h1>${esc(tx(p.title, c.lang))}</h1>
  <p class="lead">${esc([tx(p.client, c.lang), tx(p.location, c.lang)].filter(Boolean).join(', '))}</p>
</div>
<div class="pd-grid">
  <div class="pd-main">
    <section class="pd-live" aria-labelledby="pd-live-h">
      <h2 id="pd-live-h"><span class="dot" aria-hidden="true"></span>${bn ? 'কাজের অগ্রগতি' : 'Work progress'}</h2>
      ${progressBar(c, p.progress ?? 0, bn ? 'কাজের অগ্রগতি' : 'Work progress')}
      <p class="pd-last">${ups[0] ? `${bn ? 'সর্বশেষ আপডেট' : 'Last update'}: <time datetime="${esc(ups[0].date)}">${esc(fmtDate(ups[0].date, c.lang))}</time>` : bn ? 'এখনো কোনো আপডেট নেই।' : 'No updates yet.'}</p>
      ${p.status === 'ongoing' && left !== null && left >= 0 ? `<p class="pd-time">${bn ? `নির্ধারিত সময় শেষ হতে বাকি ${num(left, c.lang)} দিন` : `${left} days to the planned finish`}</p>` : ''}
    </section>
    ${p.plan && tx(p.plan, c.lang) ? `<section><h2>${bn ? 'কাজের পরিকল্পনা' : 'Plan of work'}</h2><p>${esc(tx(p.plan, c.lang))}</p></section>` : ''}
    ${ms ? `<section><h2>${bn ? 'কাজের ধাপ' : 'Stages'}</h2><ol class="ms">${ms}</ol></section>` : ''}
    <section><h2>${bn ? 'অগ্রগতির খবর' : 'Progress log'}</h2>${log ? `<ol class="plog">${log}</ol>` : `<p class="empty">${bn ? 'কাজ শুরু হলে এখানে নিয়মিত আপডেট দেওয়া হবে।' : 'Regular updates will appear here once work starts.'}</p>`}</section>
  </div>
  <aside class="pd-side">
    <dl class="pd-facts">
      ${fact(t.client, tx(p.client, c.lang))}
      ${fact(t.location, tx(p.location, c.lang))}
      ${fact(t.value, tx(p.value, c.lang))}
      ${fact(bn ? 'দরপত্র বা কার্যাদেশ' : 'Tender or work order', tx(p.tender, c.lang))}
      ${fact(bn ? 'কাজ শুরু' : 'Started', p.start ? fmtDate(p.start, c.lang) : '')}
      ${fact(bn ? 'শেষ হওয়ার কথা' : 'Planned finish', p.end ? fmtDate(p.end, c.lang) : '')}
    </dl>
    ${videos ? `<a class="btn ghost" href="${href(c, 'videos')}#p-${esc(p.id)}">${icon('play')}${bn ? 'কাজের ভিডিও দেখুন' : 'Watch the work'}</a>` : ''}
    <a class="btn ghost" href="${href(c, 'contact')}">${icon('mail')}${bn ? 'এই প্রকল্প নিয়ে প্রশ্ন করুন' : 'Ask about this project'}</a>
    <a class="pd-report" href="${href(c, 'complaint')}?site=${encodeURIComponent(tx(p.title, c.lang))}">${icon('shield')}${bn ? 'এই প্রকল্পে কোনো অনিয়ম দেখলে গোপনে জানান' : 'Report a problem on this project in confidence'}</a>
  </aside>
</div>`;
}
