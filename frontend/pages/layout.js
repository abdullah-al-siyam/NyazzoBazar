// @ts-check
import { site } from '../../shared/config.js';
import { ui, pages, mainNav, moreNav, num } from '../../shared/i18n.js';
import { icon, logoImg } from '../../shared/icons.js';
import { esc, href, tickerItem } from '../../shared/render.js';

export { esc, href };

/** @typedef {'bn'|'en'} Lang */
/** @typedef {{lang: Lang, page: string, root: string, mode: 'live'|'demo', file?: string}} Ctx */

/** Same page in the other language. */
function otherLang(/** @type {Ctx} */ c) {
  const file = pageFile(c);
  return c.lang === 'bn' ? `${c.root}en/${file}` : `${c.root}${file}`;
}

export const telHref = `tel:+88${site.phone}`;
export const phoneText = (/** @type {Lang} */ lang) => num(`${site.phone.slice(0, 5)}-${site.phone.slice(5)}`, lang);

export function brand(/** @type {Ctx} */ c) {
  return `<a class="brand" href="${href(c, 'home')}">${logoImg(c.root)}<span class="bt"><b>${esc(site.short[c.lang])}</b><small>${c.lang === 'bn' ? 'লিমিটেড' : 'Limited'}</small></span></a>`;
}

/** Document head. No inline scripts: the live site runs under a strict CSP. */
/** Output file of the current page; pages outside the menu (privacy, 404) pass ctx.file. */
const pageFile = (/** @type {Ctx} */ c) => c.file ?? pages.find((x) => x.id === c.page)?.file ?? 'index.html';

export function head(/** @type {Ctx} */ c, /** @type {string} */ title, /** @type {string} */ desc) {
  const file = pageFile(c);
  const clean = file === 'index.html' ? '' : file.replace('.html', '');
  const urlBn = `${site.domain}/${clean}`;
  const urlEn = `${site.domain}/en/${clean}`;
  const full = c.page === 'home' ? `${site.name[c.lang]} | ${site.slogan[c.lang]}` : `${title} | ${site.name[c.lang]}`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'GeneralContractor',
    name: site.name.en,
    alternateName: site.name.bn,
    url: site.domain,
    email: site.email,
    telephone: `+88${site.phone}`,
    address: { '@type': 'PostalAddress', streetAddress: site.address.en, addressLocality: 'Dhaka', addressCountry: 'BD' },
    geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lon },
  };
  return `<!DOCTYPE html>
<html lang="${c.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="claude:search" content="Bilingual Bangla and English website for Nyajjo Bazar Limited, a construction contractor in Dhaka. Visitors read services, sample projects, notices with a scrolling ticker, licences and contact details with a map. An animated construction scene, day and night modes, teal and brick colours over a faint hand-drawn sketch.">
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#0b5d63">
<meta name="nb-mode" content="${c.mode}">
<meta name="nb-root" content="${c.root}">
<link rel="canonical" href="${c.lang === 'bn' ? urlBn : urlEn}">
<link rel="alternate" hreflang="bn" href="${urlBn}">
<link rel="alternate" hreflang="en" href="${urlEn}">
<link rel="alternate" hreflang="x-default" href="${urlBn}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name[c.lang])}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${site.domain}/assets/img/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:locale" content="${c.lang === 'bn' ? 'bn_BD' : 'en_US'}">
<link rel="icon" href="${c.root}assets/img/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="${c.root}site.webmanifest">
<link rel="preload" href="${c.root}assets/fonts/nikosh.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${c.root}assets/fonts/solaimanlipi-400.woff2" as="font" type="font/woff2" crossorigin>
<script src="${c.root}assets/app/theme.js"></script>
<link rel="stylesheet" href="${c.root}assets/css/site.css">
<script type="module" src="${c.root}assets/app/site.js"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>`;
}

export function header(/** @type {Ctx} */ c, /** @type {Array<any>} */ notices) {
  const t = ui[c.lang];
  const link = (/** @type {string} */ id) => {
    const p = pages.find((x) => x.id === id);
    const cur = id === c.page ? ' aria-current="page"' : '';
    return `<a href="${href(c, id)}"${cur}>${esc(p?.nav[c.lang])}</a>`;
  };
  const moreCur = moreNav.includes(c.page) ? ' class="cur"' : '';
  const tick = notices.filter((n) => n.ticker);
  return `<a class="skip" href="#main">${t.skip}</a>
<div class="util" role="region" aria-label="${c.lang === 'bn' ? 'দ্রুত যোগাযোগ' : 'Quick contact'}">
  <div class="wrap">
    <ul>
      <li>${icon('phone')}<a href="${telHref}">${phoneText(c.lang)}</a></li>
      <li>${icon('mail')}<a href="mailto:${site.email}">${site.email}</a></li>
      <li class="hide-sm">${icon('clock')}<span>${esc(site.hours[c.lang])}</span></li>
    </ul>
    <div class="tools">
      <a class="hide-sm" href="${href(c, 'calendar')}">${icon('calendar')}<span>${t.calendarLink}</span></a>
      <button class="mode" type="button" data-dark="${t.toDark}" data-light="${t.toLight}" aria-label="${t.toDark}">${icon('moon')}</button>
      <a class="lang" href="${otherLang(c)}" hreflang="${c.lang === 'bn' ? 'en' : 'bn'}" lang="${c.lang === 'bn' ? 'en' : 'bn'}" aria-label="${t.switchLangLabel}">${icon('globe')}<span>${t.switchLang}</span></a>
    </div>
  </div>
</div>
<header class="top">
  <div class="wrap bar">
    ${brand(c)}
    <nav class="nav" aria-label="${c.lang === 'bn' ? 'প্রধান' : 'Main'}">
      ${mainNav.map(link).join('')}
      <details class="more"><summary${moreCur}>${t.more}${icon('down')}</summary><div class="drop">${moreNav.map(link).join('')}</div></details>
    </nav>
    <div class="acts">
      <a class="btn sm call" href="${telHref}" aria-label="${t.callUs} ${phoneText(c.lang)}">${icon('phone')}<span>${phoneText(c.lang)}</span></a>
      <button class="burger" type="button" aria-expanded="false" aria-controls="drawer" aria-label="${t.menu}">${icon('menu')}</button>
    </div>
  </div>
  <div class="drawer" id="drawer" hidden>
    <nav class="wrap dnav" aria-label="${t.menu}">${[...mainNav, ...moreNav].map(link).join('')}</nav>
  </div>
</header>
<div class="ticker" role="region" aria-label="${t.tickerLabel}">
  <div class="wrap tk">
    <a class="tk-l" href="${href(c, 'notices')}" aria-label="${t.tickerLabel}">${icon('bell')}<span>${t.tickerLabel}</span></a>
    <div class="tk-v"><ul class="tk-t" data-ticker>${tick.map((n) => tickerItem(c, n)).join('')}</ul></div>
  </div>
</div>`;
}

export function footer(/** @type {Ctx} */ c) {
  const t = ui[c.lang];
  return `<footer class="foot">
  <div class="wrap fgrid">
    <div class="fabout">${brand(c)}<p class="slogan">${esc(site.slogan[c.lang])}</p><p>${t.footerAbout}</p></div>
    <nav aria-label="${t.quickLinks}"><h2>${t.quickLinks}</h2><ul>${pages
      .filter((p) => p.id !== 'home' && !p.hidden)
      .map((p) => `<li><a href="${href(c, p.id)}">${esc(p.nav[c.lang])}</a></li>`)
      .join('')}</ul></nav>
    <div><h2>${t.contactUs}</h2>
      <ul class="clist">
        <li>${icon('pin')}<span>${esc(site.address[c.lang])}</span></li>
        <li>${icon('phone')}<a href="${telHref}">${phoneText(c.lang)}</a></li>
        <li>${icon('mail')}<a href="mailto:${site.email}">${site.email}</a></li>
        <li>${icon('clock')}<span>${esc(site.hours[c.lang])}</span></li>
      </ul>
    </div>
  </div>
  <div class="wrap fbot"><p>© ${num(site.founded, c.lang)} ${esc(site.name[c.lang])}${c.lang === 'bn' ? '।' : '.'} ${t.rights}${c.lang === 'bn' ? '।' : '.'}</p><a href="${c.lang === 'en' ? `${c.root}en/` : c.root}privacy.html">${t.privacy}</a></div>
</footer>
<aside class="fab" aria-label="${c.lang === 'bn' ? 'দ্রুত সাহায্য' : 'Quick help'}">
  <button class="up" type="button" aria-label="${t.toTop}" hidden>${icon('chevron')}</button>
  <button class="ask" type="button" aria-controls="chatbox" aria-expanded="false" aria-label="${t.ask}">${icon('ask')}<span>${t.ask}</span><em class="ask-n" hidden></em></button>
  <a class="wa" href="https://wa.me/${site.whatsapp}" target="_blank" rel="noopener noreferrer" aria-label="${t.whatsapp}">${icon('chat')}<span>${t.whatsapp}</span></a>
</aside>`;
}

/** Full page shell. */
export function page(/** @type {Ctx} */ c, /** @type {{title: string, desc: string, body: string, notices: Array<any>}} */ o) {
  return `${head(c, o.title, o.desc)}
<body data-page="${c.page}">
<div class="aura" aria-hidden="true"></div>
${header(c, o.notices)}
<main id="main" tabindex="-1">
${o.body}
</main>
${footer(c)}
</body>
</html>
`;
}

/** Inner-page title band with a short lead line. */
export function pageHead(/** @type {string} */ title, /** @type {string} */ lead, /** @type {string} */ extra = '') {
  return `<section class="phead band"><div class="wrap"><h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p>${extra}</div></section>`;
}

/** Small "sample content" line. */
export const sampleNote = (/** @type {Lang} */ lang) => `<p class="sample">${icon('doc')}${ui[lang].sample}</p>`;
