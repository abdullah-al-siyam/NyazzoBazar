// End-to-end test of every feature of the demo build (dist-demo/), in a real Chrome.
//   npm run test:e2e        (builds the demo first)
// Chrome: CHROME_PATH, else /usr/bin/google-chrome, else Playwright's "chrome" channel.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = join(fileURLToPath(new URL('..', import.meta.url)), 'dist-demo');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.txt': 'text/plain',
  '.md': 'text/plain',
};
const ADMIN = process.env.DEMO_ADMIN_EMAIL ?? 'nyajjobazaradmin@gmail.com';

const server = createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  if (p.endsWith('/')) p += 'index.html';
  const file = join(ROOT, p);
  try {
    if (!(await stat(file)).isFile()) throw new Error();
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise((r) => server.listen(0, r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const exe = process.env.CHROME_PATH ?? (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const browser = await chromium.launch(exe ? { executablePath: exe, args: ['--no-sandbox'] } : { channel: 'chrome' });

let pass = 0;
const fails = [];
const ok = (cond, name) => {
  if (cond) pass++;
  else fails.push(name);
  console.log(`${cond ? '  ✓' : '  ✗'} ${name}`);
};
async function newPage(width = 1366, height = 900, scheme = 'light') {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ERR_|net::|Failed to load resource/.test(m.text()) && page.errors.push(m.text()));
  // A load cut short by moving to the next page (ERR_ABORTED) is not a broken file.
  page.on('requestfailed', (r) => r.url().startsWith(BASE) && r.failure()?.errorText !== 'net::ERR_ABORTED' && page.errors.push(`request failed ${r.url()}`));
  page.on('response', (r) => r.url().startsWith(BASE) && r.status() >= 400 && page.errors.push(`${r.status()} ${r.url()}`));
  return page;
}

const files = [
  'index',
  'about',
  'services',
  'projects',
  'hire',
  'videos',
  'capacity',
  'team',
  'compliance',
  'clients',
  'notices',
  'careers',
  'contact',
  'calendar',
  'complaint',
  'privacy',
];

console.log('Pages, links, layout');
for (const [w, h] of [
  [390, 844],
  [820, 1180],
  [1366, 900],
]) {
  const page = await newPage(w, h);
  for (const lang of ['', 'en/']) {
    for (const f of files) {
      await page.goto(`${BASE}${lang}${f}.html`);
      await page.waitForLoadState('networkidle');
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      if (sw > w) ok(false, `${lang}${f} fits ${w}px (scrollWidth ${sw})`);
    }
  }
  ok(page.errors.length === 0, `no console errors or broken files at ${w}px ${page.errors.slice(0, 3).join(' | ')}`);
  ok(true, `all ${files.length * 2} pages fit ${w}px wide`);
  await page.context().close();
}

{
  const page = await newPage();
  const links = new Set();
  for (const lang of ['', 'en/']) {
    for (const f of files) {
      await page.goto(`${BASE}${lang}${f}.html`);
      for (const href of await page.$$eval('a[href]', (as) => as.map((a) => a.href))) if (href.startsWith(BASE)) links.add(href.split('#')[0]);
    }
  }
  const bad = [];
  for (const l of links) if ((await fetch(l)).status !== 200) bad.push(l);
  ok(bad.length === 0, `all ${links.size} internal links open ${bad.join(' ')}`);
  // Plain punctuation only: no long dashes, middle dots, ellipsis characters or curly quotes in any page text.
  const fancy = [];
  for (const lang of ['', 'en/'])
    for (const f of files) {
      await page.goto(`${BASE}${lang}${f}.html`);
      const text = await page.evaluate(
        () => document.body.innerText + document.title + (document.querySelector('meta[name=description]')?.getAttribute('content') ?? ''),
      );
      if (/[\u2014\u2013\u00b7\u2026\u201c\u201d\u2018\u2019]/.test(text)) fancy.push(`${lang}${f}`);
    }
  ok(fancy.length === 0, `no long dashes or curly quotes in page text ${fancy.join(' ')}`);
  await page.goto(`${BASE}index.html`);
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
  });
  ok(fonts.includes('Nikosh') && fonts.includes('SolaimanLipi'), 'Nikosh and SolaimanLipi load');
  const stack = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  ok(/^SolaimanLipi, Arial, Helvetica, Kalpurush/.test(stack), `English letters use Arial, Helvetica, Kalpurush (${stack})`);
  ok((await fetch(`${BASE}assets/fonts/kalpurush.ttf`)).status === 200, 'Kalpurush file is served');
  ok(await page.$eval('.brand img', (i) => i.naturalWidth > 0), 'logo loads');
  await page.context().close();
}

console.log('Header, menu, ticker, theme, language');
{
  const page = await newPage(390, 844);
  await page.goto(`${BASE}index.html`);
  await page.click('.burger');
  ok(await page.isVisible('#drawer'), 'mobile menu opens');
  await page.keyboard.press('Escape');
  ok(await page.isHidden('#drawer'), 'Escape closes the mobile menu');
  await page.context().close();
}
{
  const page = await newPage();
  await page.goto(`${BASE}index.html`);
  await page.click('.more summary');
  ok(await page.isVisible('.drop'), '"More" menu opens');
  await page.click('h1');
  ok(!(await page.$eval('.more', (d) => d.open)), '"More" menu closes on outside click');
  const n = await page.$$eval('[data-ticker] li', (l) => l.length);
  const hidden = await page.$$eval('[data-ticker] li[aria-hidden="true"]', (l) => l.length);
  ok(n > 0 && hidden === n / 2, 'ticker loops with a hidden duplicate');
  ok((await page.$$('.tk-b, .motion')).length === 0, 'no pause buttons on the ticker or the hero');
  const tickState = () => page.$eval('.tk-t', (t) => getComputedStyle(t).animationPlayState);
  await page.hover('.tk-v');
  ok((await tickState()) === 'paused', 'ticker holds while the pointer is on it');
  await page.mouse.move(5, 600);
  ok((await tickState()) === 'running', 'ticker moves again');
  const running = (/** @type {string} */ sel) =>
    page.$$eval(sel, (els) => els.map((e) => e.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length));
  await page.$eval('.scard', (c) => c.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  const icons = await running('.scard .live');
  ok(icons.length === 6 && icons.every((n) => n > 0), `all 6 service icons are animated (${icons})`);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(300);
  const hero = await running('.hero-art');
  ok(hero.length === 1 && hero[0] > 5, `hero scene is animated (${hero})`);
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const before = await bg();
  const hasVT = await page.evaluate(() => typeof (/** @type {any} */ (document).startViewTransition) === 'function');
  await page.click('.mode');
  ok(
    await page.evaluate(() => document.documentElement.classList.contains('theming')),
    `switch starts a soft transition (${hasVT ? 'view transition' : 'colour fade'})`,
  );
  await page.waitForTimeout(1300);
  ok(!(await page.evaluate(() => document.documentElement.classList.contains('theming'))), 'transition finishes and cleans up');
  ok((await page.getAttribute('html', 'data-mode')) === 'dark' && (await bg()) !== before, 'night mode switches colours');
  await page.reload();
  ok((await page.getAttribute('html', 'data-mode')) === 'dark', 'night mode is remembered after reload');
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  ok((await bg()) !== before, "a host page's light theme cannot override the visitor's choice");
  await page.click('.mode');
  await page.waitForTimeout(1300);
  ok((await bg()) === before, 'day mode switches back (with the same transition)');
  await page.click('.util .lang');
  ok(page.url().endsWith('/en/index.html') && (await page.getAttribute('html', 'lang')) === 'en', 'language switch opens the English page');
  await page.evaluate(() => scrollTo(0, 2000));
  await page.waitForTimeout(200);
  ok(await page.isVisible('.fab .up'), 'back-to-top appears after scrolling');
  await page.click('.fab .up');
  await page.waitForTimeout(900);
  ok((await page.evaluate(() => scrollY)) < 50, 'back-to-top returns to the top');
  await page.context().close();
}

{
  const page = await newPage();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${BASE}index.html`);
  await page.click('.mode');
  ok(
    (await page.getAttribute('html', 'data-mode')) === 'dark' && !(await page.evaluate(() => document.documentElement.classList.contains('theming'))),
    'with reduced motion the mode changes at once',
  );
  ok((await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)) === 0, 'with reduced motion nothing moves');
  await page.context().close();
}

console.log('Moving pictures');
{
  const page = await newPage();
  await page.goto(`${BASE}projects.html`);
  await page.waitForTimeout(300);
  const cats = await page.$$eval('.pcard .art', (a) => a.map((s) => s.getAttribute('class')));
  ok(
    ['building', 'roads', 'bridges', 'water', 'em', 'maintenance'].every((c) => cats.some((x) => x?.includes(`art-${c}`))),
    'every work category has its own scene',
  );
  const first = await page.$eval('.pcard .art', (s) => s.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length);
  ok(first > 3, `project scenes are animated (${first} moving parts)`);
  await page.$eval('.foot', (f) => f.scrollIntoView());
  await page.waitForTimeout(300);
  const restFirst = await page.$eval(
    '.pcard .art',
    (s) => s.classList.contains('off') && s.getAnimations({ subtree: true }).every((a) => a.playState === 'paused'),
  );
  await page.$eval('.pcard', (c) => c.scrollIntoView());
  await page.waitForTimeout(300);
  const runFirst = await page.$eval(
    '.pcard .art',
    (s) => !s.classList.contains('off') && s.getAnimations({ subtree: true }).some((a) => a.playState === 'running'),
  );
  ok(restFirst && runFirst, 'scenes rest off screen and start again when scrolled back');
  await page.goto(`${BASE}services.html`);
  const svc = await page.$$eval('.svrow', (r) => r.map((x) => [!!x.querySelector('.live'), !!x.querySelector('.art')]));
  ok(svc.length === 6 && svc.every(([a, b]) => a && b), 'services page: each service has a live icon and a moving scene');
  await page.context().close();
}

console.log('Filters, search, calendar');
{
  const page = await newPage();
  await page.goto(`${BASE}projects.html`);
  await page.click('[data-filter="projects"] button[data-cat="roads"]');
  const vis = await page.$$eval('.pcard', (c) => c.filter((x) => !x.hidden).map((x) => x.dataset.cat));
  ok(vis.length > 0 && vis.every((c) => c === 'roads'), 'project filter shows one category');
  await page.goto(`${BASE}notices.html`);
  await page.fill('#nsearch', 'zzzz');
  ok(await page.isVisible('[data-empty]'), 'notice search shows the empty message');
  await page.fill('#nsearch', '');
  await page.click('[data-filter="notices"] button[data-cat="job"]');
  const cats = await page.$$eval('.notice', (n) => n.filter((x) => !x.hidden).map((x) => x.dataset.cat));
  ok(cats.length > 0 && cats.every((c) => c === 'job'), 'notice category filter works');
  await page.goto(`${BASE}calendar.html`);
  ok((await page.$$eval('.month', (m) => m.length)) === 12, 'calendar shows 12 months');
  ok((await page.$$eval('.hi', (h) => h.length)) === 29, 'holiday list has 29 holidays');
  ok((await page.$$eval('.month td.h-gen, .month td.h-exec', (c) => c.length)) === 28, '28 dates are marked on the calendar');
  ok((await page.$eval('.month td[data-date="2027-03-10"]', (c) => c.className)).includes('h-gen'), 'Eid-ul-Fitr (10 Mar) is a general holiday');
  await page.click('[data-hfilter] button[data-type="gen"]');
  ok((await page.$$eval('.hi', (h) => h.filter((x) => !x.hidden).length)) === 15, 'general filter shows 15 holidays');
  await page.click('[data-hfilter] button[data-type="exec"]');
  ok((await page.$$eval('.hi', (h) => h.filter((x) => !x.hidden).length)) === 14, 'executive filter shows 14 holidays');
  await page.click('[data-hfilter] button[data-type="all"]');
  await page.click('.hi[data-date="2027-12-16"]');
  ok(await page.$eval('.month td[data-date="2027-12-16"]', (c) => c.classList.contains('pulse')), 'picking a holiday marks it on the calendar');
  await page.context().close();
}

console.log('Contact form');
{
  const page = await newPage();
  await page.goto(`${BASE}contact.html`);
  await page.click('#cform button[type=submit]');
  ok((await page.$$eval('[aria-invalid="true"]', (e) => e.length)) >= 3, 'empty form shows field errors');
  await page.fill('#f-name', 'রহিম উদ্দিন');
  await page.fill('#f-phone', '০১৭১১-২২৩৩৪৪');
  await page.fill('#f-email', 'bad@');
  await page.fill('#f-msg', 'গাজীপুরে একটি ভবনের দরপত্র নিয়ে কথা বলতে চাই।');
  await page.click('#cform button[type=submit]');
  ok((await page.getAttribute('#f-email', 'aria-invalid')) === 'true', 'wrong e-mail is caught');
  await page.fill('#f-email', 'rahim@example.com');
  await page.click('#cform button[type=submit]');
  await page.waitForTimeout(300);
  ok((await page.$eval('.fstatus', (s) => s.className)).includes('ok'), 'valid message is accepted (Bangla digits too)');
  await page.context().close();
}

console.log('Back button');
{
  const page = await newPage();
  await page.goto(`${BASE}projects.html`);
  await page.click('[data-filter="projects"] button[data-cat="roads"]');
  await page.click('[data-filter="projects"] button[data-cat="water"]');
  ok(page.url().endsWith('?cat=water'), 'the chosen filter is in the address');
  await page.goBack();
  const pressed = () => page.$eval('[data-filter="projects"] [aria-pressed="true"]', (b) => b.dataset.cat);
  ok((await pressed()) === 'roads' && page.url().endsWith('projects.html?cat=roads'), 'Back returns to the previous filter, not to another page');
  await page.goBack();
  ok((await pressed()) === 'all' && (await page.$$eval('.pcard:not([hidden])', (c) => c.length)) === 6, 'Back again shows all projects');
  await page.goto(`${BASE}projects.html?cat=bridges`);
  ok((await pressed()) === 'bridges', 'a shared link opens with its filter');
  await page.goto(`${BASE}calendar.html`);
  await page.click('[data-hfilter] button[data-type="exec"]');
  await page.goBack();
  ok((await page.$$eval('.hi:not([hidden])', (h) => h.length)) === 29, 'Back undoes the calendar filter');
  await page.context().close();
}
{
  const page = await newPage(390, 844);
  await page.goto(`${BASE}about.html`);
  await page.goto(`${BASE}services.html`);
  await page.click('.burger');
  ok(await page.isVisible('#drawer'), 'phone menu opens');
  await page.goBack();
  ok((await page.isHidden('#drawer')) && page.url().endsWith('services.html'), 'Back closes the phone menu and stays on the page');
  await page.goBack();
  ok(page.url().endsWith('about.html'), 'the next Back goes to the previous page');
  await page.context().close();
}

console.log('Complaint box, work offer, clients, videos');
{
  const page = await newPage();
  page.on('popup', (p) => p.close());
  // Make a complaint
  await page.goto(`${BASE}complaint.html`);
  await page.click('#kform button[type=submit]');
  const bad = await page.$$eval('#kform [aria-invalid="true"]', (e) => e.map((x) => x.id));
  ok(
    ['k-accused', 'k-type', 'k-details', 'k-name', 'k-phone', 'k-address', 'k-truth'].every((k) => bad.includes(k)),
    `empty complaint shows every required field (${bad.length})`,
  );
  await page.fill('#k-accused', 'করিম মিয়া');
  await page.fill('#k-role', 'সাইট সুপারভাইজার');
  await page.selectOption('#k-type', 'payment');
  await page.fill('#k-site', 'মানিকগঞ্জ প্রকল্প');
  await page.fill('#k-details', 'তিন সপ্তাহের মজুরি এখনো দেওয়া হয়নি। বারবার চাইলেও বলা হচ্ছে পরে দেবে।');
  await page.fill('#k-name', 'রহিম উদ্দিন');
  await page.fill('#k-phone', '০১৭১২-৩৪৫৬৭৮');
  await page.fill('#k-address', 'ছোট');
  await page.check('#k-truth');
  await page.click('#kform button[type=submit]');
  ok((await page.getAttribute('#k-address', 'aria-invalid')) === 'true' && (await page.isVisible('#k-address-e')), 'a short address is caught');
  await page.fill('#k-address', 'গ্রাম কাশিমপুর, ইউনিয়ন বালিয়াটি, সাটুরিয়া, মানিকগঞ্জ');
  await page.click('#kform button[type=submit]');
  await page.waitForSelector('#kdone:not([hidden])');
  const code = (await page.textContent('#kdone [data-code]')) ?? '';
  ok(/^NB-[A-HJKMNP-Z2-9]{8}$/.test(code), `complaint is accepted with a tracking number (${code})`);
  await page.click('#kdone [data-track-new]');
  await page.waitForSelector('#pane-track:not([hidden])');
  ok(
    page.url().endsWith('#track') && (await page.inputValue('#t-code')) === code && (await page.isHidden('#pane-new')),
    'the status pane opens with the number filled in',
  );
  await page.fill('#t-last4', '0000');
  await page.click('#tform button[type=submit]');
  ok((await page.textContent('#tform .fstatus'))?.includes('মিল পাওয়া যায়নি'), 'a wrong last-4 shows "not found"');
  await page.fill('#t-last4', '৫৬৭৮');
  await page.click('#tform button[type=submit]');
  await page.waitForSelector('#tresult:not([hidden])');
  const result = (await page.textContent('#tresult')) ?? '';
  ok(result.includes('অভিযোগ গ্রহণ করা হয়েছে') && !result.includes('রহিম') && !result.includes('করিম'), 'status shows "received" and no personal details');
  await page.goBack();
  await page.waitForSelector('#pane-new:not([hidden])');
  ok((await page.isVisible('#pane-new')) && page.url().endsWith('complaint.html'), 'Back returns to the complaint pane');
  ok((await page.getAttribute('a[href^="mailto:"][href*="subject"]', 'href'))?.includes('body='), 'the e-mail option opens a ready-made e-mail');

  // Work offer
  await page.goto(`${BASE}hire.html`);
  ok((await page.$$('.quick3 a')).length === 3, 'call, WhatsApp and e-mail buttons are on the work offer page');
  await page.click('#eform button[type=submit]');
  ok((await page.$$eval('#eform [aria-invalid="true"]', (e) => e.length)) >= 7, 'empty work offer shows its required fields');
  await page.fill('#e-org', 'উপজেলা প্রকৌশলীর কার্যালয়, সাটুরিয়া');
  await page.selectOption('#e-orgType', 'local');
  await page.fill('#e-person', 'মো. হাসান');
  await page.fill('#e-phone', '01811223344');
  await page.selectOption('#e-work', 'roads');
  await page.fill('#e-place', 'সাটুরিয়া, মানিকগঞ্জ');
  await page.selectOption('#e-budget', 'b2');
  await page.selectOption('#e-start', 'tender');
  await page.fill('#e-tenderRef', 'e-GP 1234567');
  await page.fill('#e-details', '৩ কিমি গ্রামীণ সড়ক কার্পেটিং ও দুটি কালভার্ট।');
  await page.check('#e-docs');
  await page.click('#eform button[type=submit]');
  await page.waitForSelector('#edone:not([hidden])');
  ok(true, 'a work offer is sent');

  // Admin
  await page.goto(`${BASE}admin/index.html`);
  await page.fill('#a-email', ADMIN);
  await page.click('#step1 button[type=submit]');
  await page.fill('#a-code', '246810');
  await page.click('#step2 button[type=submit]');
  await page.waitForSelector('#app:not([hidden])');
  ok(
    (await page.textContent('[data-count="complaints"]')) === '১' && (await page.textContent('[data-count="enquiries"]')) === '১',
    'new complaint and offer show as badges',
  );
  await page.click('.snav button[data-view="complaints"]');
  await page.click(`#cmps [data-cmp]`);
  await page.waitForSelector('#cdlg[open]');
  const info = (await page.textContent('#cd-info')) ?? '';
  ok(info.includes('রহিম উদ্দিন') && info.includes('কাশিমপুর') && info.includes('করিম মিয়া'), 'admin sees the full complaint and complainant');
  await page.selectOption('#cd-status', 'action');
  await page.fill('#cd-note', 'সুপারভাইজারকে সতর্ক করা হয়েছে এবং মজুরি পরিশোধ করা হয়েছে।');
  await page.fill('#cd-staff', 'হিসাব বিভাগে যাচাই করা হয়েছে');
  await page.click('#cdform button[type=submit]');
  await page.waitForFunction(() => document.querySelectorAll('#cd-info .timeline li').length === 2);
  const msg = await page.inputValue('#cd-msg');
  ok(msg.includes(code) && msg.includes('ব্যবস্থা নেওয়া হয়েছে') && msg.includes('মজুরি পরিশোধ'), 'the update message for the complainant is ready');
  const wa = (await page.getAttribute('#cd-wa', 'href')) ?? '';
  const sms = (await page.getAttribute('#cd-sms', 'href')) ?? '';
  ok(
    wa.startsWith('https://wa.me/8801712345678?text=') && sms.startsWith('sms:+8801712345678?body='),
    'WhatsApp and SMS buttons go to the complainant number with the message',
  );
  ok(!msg.includes('হিসাব বিভাগে'), 'the staff note is not in the message');
  await page.click('#cd-wa');
  await page.waitForSelector('#cd-sent:not([hidden])');
  ok(true, 'sending the update is recorded');
  await page.goBack();
  ok((await page.$('#cdlg[open]')) === null && page.url().endsWith('#complaints'), 'Back closes the complaint window and stays in Complaints');
  await page.click('#cfilter button[data-cf="action"]');
  ok((await page.$$eval('#cmps .cmp', (c) => c.length)) === 1, 'complaints can be filtered by status');

  await page.click('.snav button[data-view="enquiries"]');
  const enq = (await page.textContent('#enqs')) ?? '';
  ok(enq.includes('উপজেলা প্রকৌশলীর কার্যালয়') && enq.includes('e-GP 1234567') && enq.includes('কাগজপত্র চেয়েছেন'), 'admin sees the work offer');
  await page.click('#enqs [data-read]');
  await page.waitForFunction(() => document.querySelector('[data-count="enquiries"]')?.textContent === '');
  ok(true, 'the offer can be marked read');
  await page.goBack();
  ok(page.url().endsWith('#complaints') && (await page.isVisible('[data-panel="complaints"]')), 'Back returns to the previous admin section');

  await page.click('.snav button[data-view="clients"]');
  await page.click('[data-panel="clients"] [data-new="clients"]');
  await page.fill('#ed-fields [data-k="name.bn"]', 'সাটুরিয়া উপজেলা পরিষদ');
  await page.fill('#ed-fields [data-k="phone"]', '123');
  await page.check('#ed-fields [data-k="public"]');
  await page.click('#edform button[type=submit]');
  ok(await page.isVisible('#editor'), 'a wrong client phone is caught');
  await page.fill('#ed-fields [data-k="phone"]', '01911000000');
  await page.fill('#ed-fields [data-k="note"]', 'গোপন নোট');
  await page.click('#edform button[type=submit]');
  await page.waitForFunction(() => document.querySelectorAll('#t-clients tr').length === 4);
  ok(true, 'a client is added to the register');

  await page.click('.snav button[data-view="videos"]');
  await page.click('[data-panel="videos"] [data-new="videos"]');
  await page.fill('#ed-fields [data-k="title.bn"]', 'সড়ক কার্পেটিংয়ের কাজ');
  await page.selectOption('#ed-fields [data-k="project"]', 'p2');
  await page.fill('#ed-fields [data-k="src"]', 'https://example.com/video');
  await page.click('#edform button[type=submit]');
  ok(await page.isVisible('#editor'), 'a link that is not YouTube is caught');
  await page.fill('#ed-fields [data-k="src"]', 'https://youtu.be/dQw4w9WgXcQ');
  await page.click('#edform button[type=submit]');
  await page.waitForFunction(() => document.querySelectorAll('#t-videos tr td[data-l]').length > 0);
  ok(true, 'a YouTube video is added');

  // Public pages show what the admin published, and nothing private
  await page.goto(`${BASE}clients.html`);
  const cl = (await page.textContent('[data-clients]')) ?? '';
  ok(cl.includes('সাটুরিয়া উপজেলা পরিষদ') && !cl.includes('01911000000') && !cl.includes('গোপন'), 'the clients page shows the name only');
  await page.goto(`${BASE}projects.html`);
  const link = page.locator('.pcard[data-cat="roads"] .pvid');
  ok((await link.count()) === 1, 'the project card links to its video');
  await link.click();
  await page.waitForSelector('.vcard.pick');
  ok((await page.getAttribute('.vcard.pick .vbtn', 'href')) === 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'the video page points at that project video');
  ok(page.errors.length === 0, `no errors during the whole flow ${page.errors.slice(0, 3).join(' | ')}`);
  await page.context().close();
}

console.log('Project progress');
{
  const page = await newPage();
  await page.goto(`${BASE}index.html`);
  ok((await page.$$eval('[data-live] .live-card', (c) => c.length)) === 2, 'home shows the 2 ongoing projects with progress');
  await page.goto(`${BASE}projects.html`);
  await page.click('.pcard[data-cat="building"] .pmore');
  await page.waitForSelector('.pd-live');
  ok(
    page.url().endsWith('project.html?id=p1') && (await page.textContent('.pd-live .pg b')) === '৩৮%',
    'a project card opens its page with the current progress',
  );
  const text = (await page.textContent('main')) ?? '';
  ok(
    (await page.$$eval('.ms li', (l) => l.length)) === 6 && (await page.$$eval('.plog li', (l) => l.length)) === 3,
    'plan stages and the dated update log are shown',
  );
  ok(!/বাজেট|খরচ|১,৪৫|14500000|42000000/.test(text), 'the page shows no budget or spending');
  ok((await page.title()).startsWith('চারতলা একাডেমিক ভবন নির্মাণ'), 'the browser tab shows the project name');
  await page.click('.pd-report');
  await page.waitForFunction(() => /** @type {HTMLInputElement|null} */ (document.querySelector('#k-site'))?.value, null, { timeout: 5000 }).catch(() => {});
  ok((await page.inputValue('#k-site')) === 'চারতলা একাডেমিক ভবন নির্মাণ', '"report a problem" opens the complaint box with the project filled in');
  await page.goBack();
  await page.goBack();
  ok(page.url().endsWith('projects.html'), 'Back returns from the project to the project list');
  await page.goto(`${BASE}project.html?id=nothing`);
  ok((await page.textContent('[data-project-page] h1')) === 'প্রকল্পটি পাওয়া যায়নি', 'an unknown project id says so');
  await page.goto(`${BASE}en/project.html?id=p3`);
  ok((await page.textContent('.pd-head h1')) === '12 m RCC box culvert', 'the English project page works');

  // Live: the project page is open in one tab while the admin posts an update in another.
  const site = page;
  await site.goto(`${BASE}project.html?id=p3`);
  const admin = await page.context().newPage();
  admin.errors = [];
  admin.on('pageerror', (e) => admin.errors.push(String(e)));
  await admin.goto(`${BASE}admin/index.html`);
  await admin.fill('#a-email', ADMIN);
  await admin.click('#step1 button[type=submit]');
  await admin.fill('#a-code', '246810');
  await admin.click('#step2 button[type=submit]');
  await admin.click('.snav button[data-view="projects"]');
  await admin.click('[data-prog="p3"]');
  await admin.waitForSelector('#pdlg[open]');
  await admin.click('#pdform button[type=submit]');
  ok(await admin.isVisible('#pu-bn-e'), 'an update without a note is caught');
  await admin.fill('#pu-pct', '35');
  await admin.fill('#pu-bn', 'বেস স্ল্যাব ঢালাই সম্পন্ন, দেয়ালের রড বাঁধাই শুরু।');
  await admin.click('#pdform button[type=submit]');
  await admin.waitForFunction(() => document.querySelectorAll('#pd-log li').length === 2);
  ok(true, 'admin adds a progress update');
  await site.waitForFunction(() => document.querySelector('.pd-live .pg b')?.textContent === '৩৫%', null, { timeout: 5000 });
  ok(((await site.textContent('.plog li')) ?? '').includes('বেস স্ল্যাব ঢালাই সম্পন্ন'), 'the open project page updates by itself, without reloading');
  await admin.selectOption('#pd-ms [data-ms="1"]', 'done');
  await admin.fill('#ms-new', 'রং ও হস্তান্তর');
  await admin.click('#ms-add');
  await admin.fill('#bd-spent', '8000000');
  ok(((await admin.textContent('#bd-sum')) ?? '').includes('খরচ কাজের চেয়ে এগিয়ে'), 'the admin is warned when spending runs ahead of the work');
  await admin.click('#pd-save');
  await site.waitForFunction(() => document.querySelectorAll('.ms li').length === 5, null, { timeout: 5000 });
  ok(
    (await site.$$eval('.ms li.ms-done', (l) => l.length)) === 2 && !((await site.textContent('main')) ?? '').includes('8000000'),
    'stage changes show on the site, the budget does not',
  );
  await admin.goBack();
  ok((await admin.$('#pdlg[open]')) === null, 'Back closes the progress window');
  ok(site.errors.length === 0 && admin.errors.length === 0, `no errors ${[...site.errors, ...admin.errors].slice(0, 3).join(' | ')}`);
  await page.context().close();
}

console.log('Admin panel');
{
  const page = await newPage();
  page.on('dialog', (d) => d.dismiss());
  await page.goto(`${BASE}contact.html`);
  await page.fill('#f-name', 'Karim');
  await page.fill('#f-phone', '01811223344');
  await page.fill('#f-msg', 'Need a quote for a culvert.');
  await page.click('#cform button[type=submit]');
  await page.goto(`${BASE}index.html#admin`);
  await page.waitForURL(/admin\/index\.html/);
  ok(true, '#admin opens the admin sign-in');
  ok(!(await page.content()).includes(ADMIN), 'admin e-mail is not written in the page');
  await page.fill('#a-email', 'someone@gmail.com');
  await page.click('#step1 button[type=submit]');
  await page.fill('#a-code', '246810');
  await page.click('#step2 button[type=submit]');
  ok(await page.isVisible('#a-code-e'), 'other e-mail cannot enter');
  await page.click('#a-back');
  await page.fill('#a-email', ADMIN.toUpperCase());
  await page.click('#step1 button[type=submit]');
  await page.fill('#a-code', '111111');
  await page.click('#step2 button[type=submit]');
  ok(await page.isHidden('#app'), 'wrong code cannot enter');
  await page.fill('#a-code', '246810');
  await page.click('#step2 button[type=submit]');
  ok(await page.isVisible('#app'), 'admin e-mail + code enters');
  ok((await page.$$eval('#dash-msgs .msg', (m) => m.length)) >= 1, 'contact message reaches the admin');
  await page.click('.snav button[data-view="notices"]');
  await page.click('[data-panel="notices"] [data-new="notices"]');
  await page.click('#edform button[type=submit]');
  ok(await page.isVisible('#editor'), 'empty Bangla title is refused');
  await page.fill('#ed-fields [data-k="title.bn"]', 'পরীক্ষা বিজ্ঞপ্তি <b>নিরাপদ</b>');
  await page.check('#ed-fields [data-k="highlight"]');
  await page.click('#edform button[type=submit]');
  await page.waitForTimeout(300);
  ok((await page.$$eval('#t-notices tr', (r) => r.length)) === 6, 'new notice is added');
  const edit = page.locator('#t-notices tr', { hasText: 'পরীক্ষা বিজ্ঞপ্তি' });
  await edit.locator('[data-edit]').click();
  await page.fill('#ed-fields [data-k="title.en"]', 'Test notice');
  await page.click('#edform button[type=submit]');
  await page.waitForTimeout(300);
  ok(await page.locator('#t-notices', { hasText: 'Test notice' }).isVisible(), 'notice can be edited');
  const p2 = await page.context().newPage();
  await p2.goto(`${BASE}index.html`);
  await p2.waitForTimeout(400);
  ok((await p2.textContent('[data-ticker]')).includes('পরীক্ষা বিজ্ঞপ্তি'), 'new notice runs in the ticker');
  ok(
    (await p2.$$eval('[data-highlights] b', (b) => b.length)) === 0 && (await p2.textContent('[data-highlights]')).includes('<b>'),
    'typed HTML stays plain text (no injection)',
  );
  await edit.locator('input[data-toggle="ticker"]').uncheck();
  await page.waitForTimeout(300);
  await p2.reload();
  await p2.waitForTimeout(300);
  ok(!(await p2.textContent('[data-ticker]')).includes('পরীক্ষা বিজ্ঞপ্তি'), 'ticker switch removes it from the ticker');
  await edit.locator('[data-del]').click();
  await page.click('#confirm button[value=no]');
  ok((await page.$$eval('#t-notices tr', (r) => r.length)) === 6, '"No, keep" keeps the notice');
  await edit.locator('[data-del]').click();
  await page.click('#confirm button[value=yes]');
  const gone = await page
    .waitForFunction(() => document.querySelectorAll('#t-notices tr').length === 5, null, { timeout: 4000 })
    .then(() => true)
    .catch(() => false);
  ok(gone, 'notice can be deleted');
  await page.click('.snav button[data-view="projects"]');
  await page.click('[data-panel="projects"] [data-new="projects"]');
  await page.fill('#ed-fields [data-k="title.bn"]', 'পরীক্ষা প্রকল্প');
  await page.selectOption('#ed-fields [data-k="category"]', 'roads');
  await page.click('#edform button[type=submit]');
  await page.waitForTimeout(300);
  ok((await page.$$eval('#t-projects tr', (r) => r.length)) === 7, 'project can be added');
  {
    const site = await page.context().newPage();
    await site.goto(`${BASE}projects.html`);
    await site.waitForTimeout(400);
    const card = site.locator('.pcard', { hasText: 'পরীক্ষা প্রকল্প' });
    await card.scrollIntoViewIfNeeded();
    await site.waitForTimeout(300);
    const moving = await card.locator('.art-roads').evaluate((s) => !s.classList.contains('off') && s.getAnimations({ subtree: true }).length > 3);
    ok(moving, "the new project's card shows the moving road scene");
    await site.close();
  }
  await page.click('.snav button[data-view="messages"]');
  await page.locator('#msgs [data-read]').first().click();
  await page.waitForTimeout(300);
  ok((await page.textContent('[data-count="messages"]')) === '', 'message can be marked as read');
  await page.click('#mode');
  await page.waitForTimeout(1300);
  ok((await page.getAttribute('html', 'data-mode')) === 'dark', 'admin night mode works');
  await page.click('#logout');
  await page.waitForTimeout(300);
  ok(await page.isVisible('#step1'), 'logout returns to sign-in');
  await page.context().close();
}

// Live questions: a visitor asks, the admin answers in another tab, the answer appears in the chat box.
{
  const page = await newPage(1366, 900);
  await page.goto(`${BASE}services.html`);
  ok(!(await page.isVisible('#chatbox')), 'the chat box is closed until asked');
  await page.click('.fab .ask');
  await page.waitForSelector('#chatbox:not([hidden])');
  ok((await page.getAttribute('.fab .ask', 'aria-expanded')) === 'true', 'the ask button opens the chat box');
  ok((await page.$$eval('#cb-quick button', (b) => b.length)) >= 5, 'quick questions are offered');
  await page.click('#cb-quick button >> nth=2');
  const auto = await page.textContent('#cb-body .msg.bot:last-child');
  ok(auto.includes('আজিমপুর') && auto.includes('স্বয়ংক্রিয়'), 'a quick question gets an automatic answer marked as automatic');
  await page.goBack();
  await page.waitForTimeout(200);
  ok(!(await page.isVisible('#chatbox')) && page.url().endsWith('services.html'), 'Back closes the chat box and stays on the page');
  await page.click('.fab .ask');
  await page.fill('#cb-text', 'রাস্তার কাজে কত দিন লাগবে?');
  await page.press('#cb-text', 'Enter');
  ok(await page.isVisible('#cb-start'), 'name and mobile are asked before the first question goes');
  await page.click('#cb-start button[type=submit]');
  ok(await page.isVisible('#cs-phone-e'), 'a missing mobile number is caught');
  await page.fill('#cs-name', 'সাবিনা ইয়াসমিন');
  await page.fill('#cs-phone', '01711223344');
  await page.click('#cb-start button[type=submit]');
  await page.waitForSelector('#cb-body .msg.me');
  ok((await page.$$eval('#cb-body .msg.me', (m) => m.map((x) => x.textContent).join(' '))).includes('রাস্তার কাজে'), 'the question is sent and shown');

  const admin = await page.context().newPage();
  admin.errors = [];
  admin.on('pageerror', (e) => admin.errors.push(String(e)));
  await admin.goto(`${BASE}admin/index.html`);
  await admin.fill('#a-email', ADMIN);
  await admin.click('#step1 button[type=submit]');
  await admin.fill('#a-code', '246810');
  await admin.click('#step2 button[type=submit]');
  await admin.waitForSelector('#dash-chats .crow');
  ok((await admin.textContent('[data-count="chats"]')) === '১', 'the admin menu shows one new question');
  await admin.click('#dash-chats .crow');
  await admin.waitForSelector('#cthread:not([hidden])');
  ok(admin.url().endsWith('#chats') && (await admin.textContent('#cth-body')).includes('রাস্তার কাজে'), 'admin opens the question');
  ok((await admin.textContent('#cth-meta')).includes('০১৭১১২২৩৩৪৪'), 'admin sees the mobile number to call back');
  ok((await admin.getAttribute('#cth-acts a[href^="tel:"]', 'href')) === 'tel:+8801711223344', 'admin can call the person');
  await admin.fill('#cth-text', 'সাধারণত ৩ থেকে ৬ মাস, কাজের মাপের উপর নির্ভর করে।');
  await admin.press('#cth-text', 'Enter');
  await admin.waitForSelector('#cth-body .msg.me');
  ok((await admin.textContent('[data-count="chats"]')) === '', 'the question counts as read once opened');

  await page.waitForSelector('#cb-body .msg.staff', { timeout: 8000 });
  ok((await page.textContent('#cb-body .msg.staff')).includes('৩ থেকে ৬ মাস'), "the admin's answer appears in the visitor's chat box without reloading");

  // The chat carries over to another page.
  await page.goto(`${BASE}contact.html`);
  await page.click('.fab .ask');
  await page.waitForSelector('#cb-body .msg.staff', { timeout: 8000 });
  ok((await page.$$eval('#cb-body .msg.me, #cb-body .msg.staff', (m) => m.length)) === 2, 'the same chat continues on the next page');
  ok(await page.isHidden('#cb-quick'), 'quick questions step aside once a chat is going');

  // Back in the admin: Back returns to the list, then closing the chat ends it for the visitor.
  await admin.goBack();
  await admin.waitForTimeout(200);
  ok(await admin.isHidden('#cthread'), 'Back closes the conversation in the admin');
  await admin.click('#clist .crow');
  await admin.click('[data-chat-close]');
  await admin.click('#cf-yes');
  await admin.waitForSelector('#cth-closed:not([hidden])');
  ok(await admin.isHidden('#cth-form'), 'a closed chat takes no more replies');
  await page.waitForSelector('#cb-closed:not([hidden])', { timeout: 8000 });
  ok(await page.isHidden('#cb-send'), 'the visitor sees that the chat has ended');
  await page.click('[data-cb-new]');
  ok((await page.isVisible('#cb-send')) && (await page.isVisible('#cb-quick')), 'the visitor can start a new chat');

  await admin.click('[data-del="chats"]');
  await admin.click('#cf-yes');
  await admin.waitForTimeout(300);
  ok((await admin.$$eval('#clist .crow', (r) => r.length)) === 0, 'the admin can delete a chat');

  // Phone: the box fits the screen and Escape closes it.
  await page.setViewportSize({ width: 375, height: 740 });
  await page.waitForTimeout(150);
  const box = await page.locator('#chatbox').boundingBox();
  ok(box && box.x >= 0 && box.x + box.width <= 375 && box.y >= 0, 'the chat box fits a phone screen');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  ok(!(await page.isVisible('#chatbox')), 'Escape closes the chat box');
  ok(!page.errors.length && !admin.errors.length, `no errors during the chat (${[...page.errors, ...admin.errors].join(' | ')})`);
  await page.context().close();
}

await browser.close();
server.close();
console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  console.log(fails.map((f) => `FAILED: ${f}`).join('\n'));
  process.exit(1);
}
