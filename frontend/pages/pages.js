// @ts-check
import { site, turnstileSiteKey } from '../../shared/config.js';
import { ui, num, fmtDate, dayNames, dayShort, monthNames } from '../../shared/i18n.js';
import { holidays2027, holidaySource, optionalNote, weekday, isWeekend } from '../../shared/holidays.js';
import {
  services,
  projectCategories,
  steps,
  values,
  sectors,
  documents,
  policies,
  equipment,
  team,
  jobs,
  faqs,
  noticeCategories,
} from '../../shared/content.js';
import { icon, art, logoImg, liveIcon } from '../../shared/icons.js';
import { projectCard, noticeItem, highlightCard, clientItem, liveCard, byDate } from '../../shared/render.js';
import { quickHire } from './forms-pages.js';
import { esc, href, telHref, phoneText, pageHead, sampleNote } from './layout.js';
import { heroArt } from './hero-art.js';

/** @typedef {import('./layout.js').Ctx} Ctx */
/** @typedef {{title: string, desc: string, body: string}} PageOut */
/** @typedef {{notices: Array<any>, projects: Array<any>, videos: Array<any>, clients: Array<any>}} Data */

/** Pick Bangla or English text inline. */
const L = (/** @type {Ctx} */ c, /** @type {string} */ bn, /** @type {string} */ en) => (c.lang === 'bn' ? bn : en);

const sectionHead = (/** @type {string} */ title, /** @type {string} */ link = '', /** @type {string} */ label = '') =>
  `<div class="shead"><h2>${esc(title)}</h2>${link ? `<a class="more-link" href="${link}">${esc(label)}${icon('chevron')}</a>` : ''}</div>`;

const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${site.geo.lat},${site.geo.lon}`;

/** Office map. The live site embeds OpenStreetMap; the offline demo cannot load outside maps. */
function mapBlock(/** @type {Ctx} */ c) {
  const t = ui[c.lang];
  const d = 0.005;
  const bbox = [site.geo.lon - d * 1.4, site.geo.lat - d, site.geo.lon + d * 1.4, site.geo.lat + d].map((v) => v.toFixed(4)).join(',');
  const osm = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${site.geo.lat},${site.geo.lon}`;
  const inner =
    c.mode === 'live'
      ? `<iframe title="${t.mapTitle}" src="${osm}" loading="lazy" referrerpolicy="no-referrer"></iframe>`
      : `<div class="map-demo">${icon('pin')}<p><b>${esc(site.address[c.lang])}</b><br>${L(c, 'আসল ওয়েবসাইটে এখানে ইন্টারেক্টিভ ম্যাপে অফিসের পিন দেখাবে। ডেমো লিংকে বাইরের ম্যাপ লোড হয় না।', 'On the live website an interactive map with the office pin shows here. The demo link cannot load outside maps.')}</p></div>`;
  return `<figure class="map">${inner}<figcaption><span>${icon('pin')}${t.mapTitle}</span><a href="${mapsUrl}" target="_blank" rel="noopener noreferrer">${t.openMap}${icon('external')}</a></figcaption></figure>`;
}

function contactList(/** @type {Ctx} */ c) {
  const t = ui[c.lang];
  return `<ul class="cinfo">
  <li>${icon('pin')}<div><span>${t.address}</span><b>${esc(site.address[c.lang])}</b></div></li>
  <li>${icon('phone')}<div><span>${t.phone}</span><a href="${telHref}"><b>${phoneText(c.lang)}</b></a></div></li>
  <li>${icon('mail')}<div><span>${t.email}</span><a href="mailto:${site.email}"><b>${site.email}</b></a></div></li>
  <li>${icon('clock')}<div><span>${t.hours}</span><b>${esc(site.hours[c.lang])}</b></div></li>
  <li data-next-holiday-item hidden>${icon('calendar')}<div><span>${L(c, 'পরবর্তী সরকারি ছুটি (অফিস বন্ধ)', 'Next government holiday (office closed)')}</span><a href="${href(c, 'calendar')}"><b data-next-holiday></b></a></div></li>
</ul>`;
}

function serviceCard(/** @type {Ctx} */ c, /** @type {any} */ s) {
  return `<a class="scard" href="${href(c, 'services')}#${s.id}"><span class="sic lv">${liveIcon(s.id)}</span><h3>${esc(s.title[c.lang])}</h3><p>${esc(s.text[c.lang])}</p></a>`;
}

function faqList(/** @type {Ctx} */ c) {
  return `<div class="faq">${faqs.map((f) => `<details><summary>${esc(f.q[c.lang])}${icon('down')}</summary><p>${esc(f.a[c.lang])}</p></details>`).join('')}</div>`;
}

const ctaBand = (/** @type {Ctx} */ c) => `<section class="band cta"><div class="wrap ctain">
  <div><h2>${L(c, 'নতুন প্রকল্প বা দরপত্র নিয়ে আলোচনা করতে চান?', 'Planning a project or a tender?')}</h2>
  <p>${L(c, 'কাজের বিবরণ পাঠান। এক কর্মদিবসের মধ্যে একজন প্রকৌশলী যোগাযোগ করবেন।', 'Send the work details and an engineer will call you within one working day.')}</p></div>
  <div class="ctas"><a class="btn light" href="${href(c, 'hire')}">${ui[c.lang].talk}</a><a class="btn ghost-light" href="${telHref}">${icon('phone')}${phoneText(c.lang)}</a></div>
</div></section>`;

/* ---------------- Pages ---------------- */

/** @returns {PageOut} */
export function home(/** @type {Ctx} */ c, /** @type {Data} */ d) {
  const t = ui[c.lang];
  const hl = d.notices
    .filter((n) => n.highlight)
    .sort(byDate)
    .slice(0, 3);
  const creds = [
    ['doc', L(c, 'e-GP তে সরকারি দরপত্র', 'Government tenders on e-GP'), L(c, 'সরকারি ক্রয় প্রক্রিয়ায় সরাসরি অংশগ্রহণ', 'Direct part in public procurement')],
    ['hammer', L(c, '৬ ধরনের নির্মাণ সেবা', '6 kinds of construction work'), L(c, 'সিভিল থেকে ইলেকট্রিক্যাল পর্যন্ত', 'From civil to electrical')],
    ['shield', L(c, 'প্রতিটি সাইটে নিরাপত্তা কর্মকর্তা', 'A safety officer on every site'), L(c, 'প্রতিদিন নিরাপত্তা সভা', 'Daily safety briefings')],
    ['pin', L(c, 'প্রধান অফিস আজিমপুর, ঢাকা', 'Head office in Azimpur, Dhaka'), L(c, 'প্রকল্প এলাকায় সাইট অফিস', 'Site offices at every project')],
  ];
  const body = `
<section class="hero band"><div class="wrap hgrid">
  <div class="hcopy">
    <p class="kick">${esc(site.tagline[c.lang])}</p>
    <h1>${esc(site.slogan[c.lang])}</h1>
    <span class="bricks" aria-hidden="true"></span>
    <p class="lead">${L(c, 'সরকারি ও বেসরকারি প্রকল্পে সড়ক, সেতু, ভবন, ড্রেনেজ ও বিদ্যুতায়নের কাজ করি। দরপত্রের মান মেনে, সময়মতো, স্বচ্ছ হিসাবসহ।', 'Roads, bridges, buildings, drainage and electrical works for public and private clients. Built to the tender specification, on time, with open accounts.')}</p>
    <div class="ctas"><a class="btn" href="${href(c, 'hire')}">${t.talk}</a><a class="btn ghost" href="${href(c, 'services')}">${t.seeServices}</a></div>
  </div>
  <div class="hart">${heroArt}</div>
</div></section>
<section class="cred" aria-label="${L(c, 'এক নজরে', 'At a glance')}"><div class="wrap"><ul>${creds
    .map(([i, h, p]) => `<li>${icon(i)}<div><b>${h}</b><span>${p}</span></div></li>`)
    .join('')}</ul></div></section>

<section class="band hls"><div class="wrap">
  ${sectionHead(L(c, 'হাইলাইটস', 'Highlights'), href(c, 'notices'), t.allNotices)}
  <div class="hlgrid" data-highlights>${hl.map((n) => highlightCard(c, n)).join('')}</div>
</div></section>

<section class="band livesec"><div class="wrap">
  ${sectionHead(L(c, 'চলমান কাজ, নিয়মিত অগ্রগতি', 'Work in progress, updated regularly'), href(c, 'projects'), L(c, 'সব প্রকল্প', 'All projects'))}
  ${sampleNote(c.lang)}
  <div class="livegrid" data-live>${d.projects
    .filter((p) => p.status === 'ongoing')
    .map((p) => liveCard(c, p))
    .join('')}</div>
</div></section>

<section class="band"><div class="wrap">
  ${sectionHead(L(c, 'আমরা যে কাজ করি', 'What we build'), href(c, 'services'), t.seeAll)}
  <div class="sgrid">${services.map((s) => serviceCard(c, s)).join('')}</div>
</div></section>

<section class="band soft hireband"><div class="wrap">
  ${sectionHead(L(c, 'কাজ দিতে চান?', 'Want to hire us?'), href(c, 'hire'), L(c, 'কাজের প্রস্তাব পাঠান', 'Send a work offer'))}
  <p class="lead">${L(c, 'সরকারি দপ্তর, স্থানীয় সরকার বা বেসরকারি প্রতিষ্ঠান, যে-ই হোন, এখনই কথা বলুন।', 'Government office, local body or private company, talk to us now.')}</p>
  ${quickHire(c)}
</div></section>

<section class="band deep"><div class="wrap">
  ${sectionHead(L(c, 'দরপত্র থেকে হস্তান্তর, পাঁচ ধাপে কাজ', 'From tender to handover in five steps'))}
  <ol class="steps">${steps.map((s, i) => `<li><span class="sn">${num(i + 1, c.lang)}</span><h3>${esc(s.title[c.lang])}</h3><p>${esc(s.text[c.lang])}</p></li>`).join('')}</ol>
</div></section>

<section class="band"><div class="wrap">
  ${sectionHead(L(c, 'প্রকল্প', 'Projects'), href(c, 'projects'), t.seeAll)}
  ${sampleNote(c.lang)}
  <div class="pgrid" data-projects data-limit="3">${d.projects
    .slice(0, 3)
    .map((p) => projectCard(c, p, d.videos.filter((v) => v.project === p.id).length))
    .join('')}</div>
</div></section>

<section class="band soft"><div class="wrap">
  ${sectionHead(L(c, 'যাদের জন্য কাজ করি', 'Who we work for'), href(c, 'clients'), t.seeAll)}
  <ul class="secgrid">${sectors.map((s) => `<li><h3>${esc(s.title[c.lang])}</h3><p>${esc(s.text[c.lang])}</p></li>`).join('')}</ul>
</div></section>

<section class="band"><div class="wrap split">
  <div>
    <h2>${L(c, 'দরপত্রের কাগজপত্র এক জায়গায়', 'Tender documents in one place')}</h2>
    <p>${L(c, 'ক্রয়কারী প্রতিষ্ঠান যেসব কাগজ যাচাই করে, যেমন নিবন্ধন, লাইসেন্স, কর ও তালিকাভুক্তি, তার তালিকা ও অবস্থা দেখুন।', 'See the registrations, licences, tax and enlistment papers that procuring entities check, and their status.')}</p>
    <ul class="checks">${documents
      .slice(0, 5)
      .map((x) => `<li>${icon('check')}${esc(x.title[c.lang])}</li>`)
      .join('')}</ul>
    <a class="btn ghost" href="${href(c, 'compliance')}">${L(c, 'লাইসেন্স ও কমপ্লায়েন্স দেখুন', 'View licences and compliance')}</a>
  </div>
  <div><h2>${L(c, 'সাধারণ প্রশ্ন', 'Common questions')}</h2>${faqList(c)}</div>
</div></section>

${ctaBand(c)}

<section class="band"><div class="wrap split">
  <div><h2>${L(c, 'অফিসে আসুন', 'Visit our office')}</h2>${contactList(c)}</div>
  ${mapBlock(c)}
</div></section>`;
  return {
    title: L(c, 'হোম', 'Home'),
    desc: L(
      c,
      'ন্যায্য বাজার লিমিটেড সড়ক, সেতু, ভবন, ড্রেনেজ ও ইলেকট্রিক্যাল কাজের প্রথম শ্রেণীর ঠিকাদার প্রতিষ্ঠান। অফিস আজিমপুর, ঢাকা।',
      'Nyajjo Bazar Limited is a first-class contractor for roads, bridges, buildings, drainage and electrical works, based in Azimpur, Dhaka.',
    ),
    body,
  };
}

/** @returns {PageOut} */
export function about(/** @type {Ctx} */ c) {
  const facts = [
    [L(c, 'প্রতিষ্ঠার সাল', 'Founded'), num(site.founded, c.lang)],
    [L(c, 'ধরন', 'Type'), L(c, 'প্রাইভেট লিমিটেড কোম্পানি', 'Private limited company')],
    [L(c, 'প্রধান অফিস', 'Head office'), L(c, 'আজিমপুর, ঢাকা', 'Azimpur, Dhaka')],
    [L(c, 'কাজের এলাকা', 'Work area'), L(c, 'সারা বাংলাদেশ', 'All of Bangladesh')],
  ];
  const body = `${pageHead(L(c, 'আমাদের সম্পর্কে', 'About us'), L(c, 'ন্যায্য দামে, ন্যায্য মানে, ন্যায্য সময়ে কাজ। এই লক্ষ্য নিয়েই ন্যায্য বাজার লিমিটেডের যাত্রা শুরু।', 'Nyajjo Bazar Limited began with one aim: work at a fair price, to a fair standard, in fair time.'))}
<section class="band"><div class="wrap split">
  <div class="prose">
    <h2>${L(c, 'আমরা কারা', 'Who we are')}</h2>
    <p>${L(c, 'ন্যায্য বাজার লিমিটেড ঢাকাভিত্তিক একটি নির্মাণ ও প্রকৌশল সেবা প্রতিষ্ঠান। আমরা সরকারি দপ্তর, স্থানীয় সরকার প্রতিষ্ঠান ও বেসরকারি কোম্পানির জন্য ভবন, সড়ক, সেতু, ড্রেনেজ এবং ইলেকট্রিক্যাল কাজ করি।', 'Nyajjo Bazar Limited is a Dhaka-based construction and engineering services company. We build buildings, roads, bridges, drainage and electrical works for government offices, local government bodies and private companies.')}</p>
    <p>${L(c, '"ন্যায্য" শব্দটাই আমাদের কাজের নিয়ম: ক্লায়েন্টের কাছে ন্যায্য দাম, শ্রমিকের ন্যায্য মজুরি, আর দরপত্রে যা লেখা আছে ঠিক সেই মানের কাজ।', '"Nyajjo" means fair, and it is how we work: a fair price for the client, fair wages for workers, and exactly the quality the tender asks for.')}</p>
  </div>
  <dl class="factbox">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
</div></section>
<section class="band soft"><div class="wrap mv">
  <div><h2>${L(c, 'লক্ষ্য', 'Mission')}</h2><p>${L(c, 'দেশের অবকাঠামো উন্নয়নে মানসম্মত, নিরাপদ ও টেকসই নির্মাণ কাজ সময়মতো সম্পন্ন করা।', 'To deliver safe, durable, quality construction on time for the infrastructure of the country.')}</p></div>
  <div><h2>${L(c, 'ভবিষ্যৎ ভাবনা', 'Vision')}</h2><p>${L(c, 'সততা ও দক্ষতার জন্য দেশের সবচেয়ে বিশ্বস্ত ঠিকাদার প্রতিষ্ঠানগুলোর একটি হওয়া।', 'To be one of the most trusted contractors in the country for integrity and skill.')}</p></div>
</div></section>
<section class="band"><div class="wrap">
  ${sectionHead(L(c, 'আমাদের মূল্যবোধ', 'Our values'))}
  <ul class="vgrid">${values.map((v) => `<li><h3>${esc(v.title[c.lang])}</h3><p>${esc(v.text[c.lang])}</p></li>`).join('')}</ul>
</div></section>
<section class="band deep"><div class="wrap">
  ${sectionHead(L(c, 'যেভাবে কাজ করি', 'How we work'))}
  <ol class="steps">${steps.map((s, i) => `<li><span class="sn">${num(i + 1, c.lang)}</span><h3>${esc(s.title[c.lang])}</h3><p>${esc(s.text[c.lang])}</p></li>`).join('')}</ol>
</div></section>
${ctaBand(c)}`;
  return {
    title: L(c, 'আমাদের সম্পর্কে', 'About us'),
    desc: L(c, 'ন্যায্য বাজার লিমিটেডের পরিচিতি, লক্ষ্য, মূল্যবোধ ও কাজের পদ্ধতি।', 'About Nyajjo Bazar Limited: who we are, our mission, values and way of working.'),
    body,
  };
}

/** @returns {PageOut} */
export function servicesPage(/** @type {Ctx} */ c) {
  const body = `${pageHead(L(c, 'সেবাসমূহ', 'Services'), L(c, 'সিভিল নির্মাণ থেকে বিদ্যুতায়ন ও রক্ষণাবেক্ষণ পর্যন্ত পুরো কাজ এক প্রতিষ্ঠানের অধীনে।', 'From civil construction to electrification and maintenance, the whole job under one contractor.'), `<nav class="chips scroll" aria-label="${L(c, 'সেবার তালিকা', 'Service list')}">${services.map((s) => `<a href="#${s.id}">${esc(s.title[c.lang])}</a>`).join('')}</nav>`)}
<section class="band"><div class="wrap svlist">
${services
  .map(
    (s) => `<article class="svrow" id="${s.id}">
  <div class="svart">${art(s.id === 'roads' ? 'roads' : s.id === 'bridges' ? 'bridges' : s.id, `sv-${s.id}`)}</div>
  <div class="svtext">
    <h2><span class="sic lv">${liveIcon(s.id)}</span>${esc(s.title[c.lang])}</h2>
    <p>${esc(s.text[c.lang])}</p>
    <ul class="checks two">${s.scope[c.lang].map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul>
  </div>
</article>`,
  )
  .join('')}
</div></section>
${ctaBand(c)}`;
  return {
    title: L(c, 'সেবাসমূহ', 'Services'),
    desc: L(
      c,
      'ভবন, সড়ক, ব্রিজ-কালভার্ট, পানি ও ড্রেনেজ, ইলেকট্রিক্যাল ও রক্ষণাবেক্ষণ সেবা।',
      'Buildings, roads, bridges and culverts, water and drainage, electrical and maintenance services.',
    ),
    body,
  };
}

/** @returns {PageOut} */
export function projects(/** @type {Ctx} */ c, /** @type {Data} */ d) {
  const t = ui[c.lang];
  const body = `${pageHead(L(c, 'প্রকল্প', 'Projects'), L(c, 'চলমান, সম্পন্ন ও পরিকল্পিত কাজের তালিকা। বিভাগ বেছে নিয়ে দেখুন।', 'Ongoing, completed and planned work. Pick a category to filter.'))}
<section class="band"><div class="wrap">
  <div class="chips" role="group" aria-label="${L(c, 'বিভাগ অনুযায়ী দেখুন', 'Filter by category')}" data-filter="projects">
    ${projectCategories.map((p, i) => `<button type="button" data-cat="${p.id}" aria-pressed="${i === 0}">${esc(p.label[c.lang])}</button>`).join('')}
  </div>
  ${sampleNote(c.lang)}
  <h2 class="vh">${L(c, 'প্রকল্পের তালিকা', 'Project list')}</h2>
  <div class="pgrid" data-projects>${d.projects.map((p) => projectCard(c, p, d.videos.filter((v) => v.project === p.id).length)).join('')}</div>
  <p class="empty" data-empty hidden>${t.noProjects}</p>
</div></section>
${ctaBand(c)}`;
  return {
    title: L(c, 'প্রকল্প', 'Projects'),
    desc: L(c, 'ন্যায্য বাজার লিমিটেডের চলমান ও সম্পন্ন নির্মাণ প্রকল্প।', 'Ongoing and completed construction projects of Nyajjo Bazar Limited.'),
    body,
  };
}

/** @returns {PageOut} */
export function capacity(/** @type {Ctx} */ c) {
  const t = ui[c.lang];
  const caps = [
    [
      'users',
      L(c, 'জনবল', 'People'),
      L(
        c,
        'সিভিল ও ইলেকট্রিক্যাল প্রকৌশলী, সাইট সুপারভাইজার, দক্ষ রাজমিস্ত্রি, রড ও কাঠমিস্ত্রি দল।',
        'Civil and electrical engineers, site supervisors, skilled masons, steel fixers and carpenters.',
      ),
    ],
    [
      'shield',
      L(c, 'মান পরীক্ষা', 'Quality testing'),
      L(
        c,
        'স্লাম্প টেস্ট সাইটেই; সিলিন্ডার ও রড পরীক্ষা স্বীকৃত বিশ্ববিদ্যালয় বা সরকারি ল্যাবে।',
        'Slump tests on site; cylinder and rebar tests at recognised university or government labs.',
      ),
    ],
    [
      'building',
      L(c, 'সাইট অফিস', 'Site offices'),
      L(c, 'প্রতিটি প্রকল্পে সাইট অফিস, মালামাল গুদাম ও দৈনিক অগ্রগতি রেজিস্টার।', 'A site office, material store and daily progress register on every project.'),
    ],
    [
      'doc',
      L(c, 'দরপত্র দল', 'Tender desk'),
      L(c, 'e-GP তে দরপত্র প্রস্তুত, জমা ও চুক্তি ব্যবস্থাপনার জন্য আলাদা দল।', 'A dedicated team to prepare and submit e-GP tenders and manage contracts.'),
    ],
  ];
  const body = `${pageHead(L(c, 'যন্ত্রপাতি ও সক্ষমতা', 'Equipment and capacity'), L(c, 'বড় কাজ নির্ভরযোগ্যভাবে শেষ করতে যে জনবল, যন্ত্রপাতি ও ব্যবস্থা আমাদের আছে।', 'The people, machines and systems we use to finish large jobs reliably.'))}
<section class="band"><div class="wrap">
  <h2 class="vh">${L(c, 'আমাদের সক্ষমতা', 'What we have')}</h2>
  <ul class="capgrid">${caps.map(([i, h, p]) => `<li><span class="sic">${icon(i)}</span><h3>${h}</h3><p>${p}</p></li>`).join('')}</ul>
</div></section>
<section class="band soft"><div class="wrap">
  ${sectionHead(L(c, 'যন্ত্রপাতির তালিকা', 'Equipment list'))}
  ${sampleNote(c.lang)}
  <div class="tablewrap"><table class="stack"><thead><tr><th>${t.item}</th><th>${t.use}</th><th>${t.qty}</th></tr></thead><tbody>
  ${equipment.map((e) => `<tr><td data-l="${t.item}">${esc(e.name[c.lang])}</td><td data-l="${t.use}">${esc(e.use[c.lang])}</td><td data-l="${t.qty}" class="numc">${num(e.qty, c.lang)}</td></tr>`).join('')}
  </tbody></table></div>
</div></section>
${ctaBand(c)}`;
  return {
    title: L(c, 'সক্ষমতা', 'Capacity'),
    desc: L(c, 'জনবল, যন্ত্রপাতি, মান পরীক্ষা ও দরপত্র ব্যবস্থাপনার সক্ষমতা।', 'Our people, equipment, quality testing and tender capacity.'),
    body,
  };
}

/** @returns {PageOut} */
export function teamPage(/** @type {Ctx} */ c) {
  const t = ui[c.lang];
  const body = `${pageHead(L(c, 'আমাদের টিম', 'Our team'), L(c, 'অভিজ্ঞ প্রকৌশলী ও ব্যবস্থাপকদের একটি দল প্রতিটি প্রকল্প তত্ত্বাবধান করে।', 'Experienced engineers and managers oversee every project.'))}
<section class="band"><div class="wrap">
  ${sampleNote(c.lang)}
  <h2 class="vh">${L(c, 'দলের সদস্য', 'Team members')}</h2>
  <ul class="tgrid">${team.map((m) => `<li><span class="avatar">${logoImg(c.root)}</span><h3>${t.nameTbd}</h3><p>${esc(m.role[c.lang])}</p></li>`).join('')}</ul>
</div></section>
<section class="band soft"><div class="wrap split">
  <div><h2>${L(c, 'আমাদের সাথে কাজ করুন', 'Work with us')}</h2><p>${L(c, 'প্রকৌশলী, সুপারভাইজার ও দরপত্র সহকারী পদে নিয়োগ চলছে।', 'We are hiring engineers, supervisors and tender assistants.')}</p></div>
  <div class="ctas end"><a class="btn" href="${href(c, 'careers')}">${L(c, 'খোলা পদ দেখুন', 'See open roles')}</a></div>
</div></section>`;
  return {
    title: L(c, 'টিম', 'Team'),
    desc: L(c, 'ন্যায্য বাজার লিমিটেডের ব্যবস্থাপনা ও প্রকৌশল দল।', 'Management and engineering team of Nyajjo Bazar Limited.'),
    body,
  };
}

/** @returns {PageOut} */
export function compliance(/** @type {Ctx} */ c) {
  const t = ui[c.lang];
  const body = `${pageHead(L(c, 'লাইসেন্স ও কমপ্লায়েন্স', 'Licences and compliance'), L(c, 'সরকারি ক্রয়কারী প্রতিষ্ঠান ও কোম্পানি যে কাগজপত্র যাচাই করে, তার তালিকা ও অবস্থা।', 'The documents procuring entities and companies check, with their status.'))}
<section class="band"><div class="wrap split">
  <div>
    <h2>${L(c, 'নিবন্ধন ও লাইসেন্স', 'Registrations and licences')}</h2>
    <p>${L(c, 'প্রতিটি নম্বর ইস্যু হওয়ার পর এখানে যুক্ত হবে। মূল কপি অফিসে দেখা যাবে।', 'Each number is added here once issued. Originals can be seen at the office.')}</p>
    <div class="tablewrap"><table class="doctable"><tbody>
    ${documents.map((x) => `<tr><td>${icon('doc')}${esc(x.title[c.lang])}</td><td><span class="pending">${t.docStatus}</span></td></tr>`).join('')}
    </tbody></table></div>
  </div>
  <div class="egp">
    <h2>${L(c, 'e-GP তে দরপত্র', 'Tendering on e-GP')}</h2>
    <p>${L(c, 'বাংলাদেশে সরকারি ক্রয় এখন ইলেকট্রনিক গভর্নমেন্ট প্রকিউরমেন্ট (e-GP) পোর্টালে হয়। দরপত্রদাতা হিসেবে নিবন্ধনের জন্য ট্রেড লাইসেন্স, TIN, ভ্যাট নিবন্ধন এবং লিমিটেড কোম্পানির মেমোরেন্ডাম ও আর্টিকেলস লাগে।', 'Public procurement in Bangladesh runs on the e-GP portal. Registering as a tenderer needs a trade licence, TIN, VAT registration and, for limited companies, the memorandum and articles.')}</p>
    <p>${L(c, 'আমরা পাবলিক প্রকিউরমেন্ট আইন ২০০৬ ও প্রযোজ্য বিধিমালা মেনে দরপত্রে অংশ নিই।', 'We bid under the Public Procurement Act 2006 and the rules that apply.')}</p>
  </div>
</div></section>
<section class="band soft"><div class="wrap">
  ${sectionHead(L(c, 'আমাদের নীতিমালা', 'Our policies'))}
  <ul class="vgrid">${policies.map((p) => `<li><h3>${esc(p.title[c.lang])}</h3><p>${esc(p.text[c.lang])}</p></li>`).join('')}</ul>
</div></section>
${ctaBand(c)}`;
  return {
    title: L(c, 'লাইসেন্স ও কমপ্লায়েন্স', 'Licences and compliance'),
    desc: L(
      c,
      'নিবন্ধন, ট্রেড লাইসেন্স, TIN, BIN, e-GP ও তালিকাভুক্তির তথ্য এবং প্রতিষ্ঠানের নীতিমালা।',
      'Registration, trade licence, TIN, BIN, e-GP and enlistment details, and company policies.',
    ),
    body,
  };
}

/** @returns {PageOut} */
export function clients(/** @type {Ctx} */ c, /** @type {Data} */ d) {
  const body = `${pageHead(L(c, 'ক্লায়েন্ট ও খাত', 'Clients and sectors'), L(c, 'সরকারি দপ্তর থেকে বেসরকারি শিল্প পর্যন্ত, যাদের জন্য আমরা কাজ করি।', 'From government departments to private industry, the clients we work for.'))}
<section class="band"><div class="wrap">
  ${sectionHead(L(c, 'যাদের সাথে কাজ করেছি', 'Clients we have worked with'))}
  ${sampleNote(c.lang)}
  <ul class="clientlist" data-clients>${d.clients
    .filter((x) => x.public)
    .map((x) => clientItem(c, x))
    .join('')}</ul>
  <p class="empty" data-empty ${d.clients.some((x) => x.public) ? 'hidden' : ''}>${L(c, 'ক্লায়েন্টের তালিকা শিগগিরই যুক্ত হবে।', 'The client list will be added soon.')}</p>
</div></section>
<section class="band soft"><div class="wrap">
  ${sectionHead(L(c, 'যে খাতে কাজ করি', 'Sectors we serve'))}
  <ul class="secgrid big">${sectors.map((s) => `<li><h3>${esc(s.title[c.lang])}</h3><p>${esc(s.text[c.lang])}</p></li>`).join('')}</ul>
</div></section>
<section class="band soft"><div class="wrap split">
  <div class="prose">
    <h2>${L(c, 'সরকারি ক্লায়েন্টদের জন্য', 'For government clients')}</h2>
    <p>${L(c, 'দরপত্রের সকল কাগজপত্র, পারফরম্যান্স সিকিউরিটি ও কাজের অগ্রগতি প্রতিবেদন নির্ধারিত ফরম্যাটে জমা দিই। চুক্তি বাস্তবায়নের প্রতিটি ধাপ রেকর্ড রাখা হয়।', 'We submit every tender document, performance security and progress report in the required format, and keep records of each stage of the contract.')}</p>
  </div>
  <div class="prose">
    <h2>${L(c, 'বেসরকারি ক্লায়েন্টদের জন্য', 'For private clients')}</h2>
    <p>${L(c, 'সাইট দেখে বিস্তারিত ব্যয় প্রাক্কলন, লিখিত চুক্তি, সাপ্তাহিক অগ্রগতি প্রতিবেদন এবং হস্তান্তরের পর ত্রুটি মেরামতের নিশ্চয়তা।', 'A detailed estimate after a site visit, a written contract, weekly progress reports and defect repairs after handover.')}</p>
  </div>
</div></section>
${ctaBand(c)}`;
  return {
    title: L(c, 'ক্লায়েন্ট', 'Clients'),
    desc: L(
      c,
      'সরকারি, স্থানীয় সরকার, শিক্ষা, স্বাস্থ্য ও বেসরকারি খাতের জন্য নির্মাণ সেবা।',
      'Construction services for government, local government, education, health and private clients.',
    ),
    body,
  };
}

/** @returns {PageOut} */
export function notices(/** @type {Ctx} */ c, /** @type {Data} */ d) {
  const t = ui[c.lang];
  const cats = [['all', { bn: 'সব', en: 'All' }], ...Object.entries(noticeCategories)];
  const body = `${pageHead(L(c, 'বিজ্ঞপ্তি', 'Notices'), L(c, 'দরপত্র, নিয়োগ, সরবরাহ ও অফিসের সব ঘোষণা।', 'Tender, job, supply and office announcements.'))}
<section class="band"><div class="wrap">
  <div class="ntools">
    <label class="search">${icon('search')}<span class="vh">${t.searchNotices}</span><input id="nsearch" type="search" placeholder="${t.searchNotices}" autocomplete="off"></label>
    <div class="chips" role="group" aria-label="${L(c, 'বিভাগ', 'Category')}" data-filter="notices">
      ${cats.map(([id, lab], i) => `<button type="button" data-cat="${id}" aria-pressed="${i === 0}">${esc(/** @type {any} */ (lab)[c.lang])}</button>`).join('')}
    </div>
  </div>
  <h2 class="vh">${L(c, 'সব বিজ্ঞপ্তি', 'All notices')}</h2>
  <div class="nlist" data-notices>${[...d.notices]
    .sort(byDate)
    .map((n) => noticeItem(c, n))
    .join('')}</div>
  <p class="empty" data-empty hidden>${t.noNotices}</p>
</div></section>`;
  return {
    title: L(c, 'বিজ্ঞপ্তি', 'Notices'),
    desc: L(c, 'ন্যায্য বাজার লিমিটেডের সর্বশেষ বিজ্ঞপ্তি ও ঘোষণা।', 'Latest notices and announcements from Nyajjo Bazar Limited.'),
    body,
  };
}

/** @returns {PageOut} */
export function careers(/** @type {Ctx} */ c) {
  const subj = encodeURIComponent('Job application');
  const body = `${pageHead(L(c, 'ক্যারিয়ার', 'Careers'), L(c, 'দক্ষ মানুষদের নিয়ে আমরা বড় হচ্ছি। নিচের পদে আবেদন করুন।', 'We are growing with skilled people. Apply for the roles below.'))}
<section class="band"><div class="wrap">
  ${sampleNote(c.lang)}
  <h2 class="vh">${L(c, 'খালি পদ', 'Open roles')}</h2>
  <ul class="jobs">${jobs.map((j) => `<li><div><h3>${esc(j.title[c.lang])}</h3><p class="jm">${esc(j.meta[c.lang])}</p><p>${esc(j.req[c.lang])}</p></div><a class="btn ghost" href="mailto:${site.email}?subject=${subj}">${L(c, 'আবেদন করুন', 'Apply')}</a></li>`).join('')}</ul>
</div></section>
<section class="band soft"><div class="wrap split">
  <div class="prose"><h2>${L(c, 'কীভাবে আবেদন করবেন', 'How to apply')}</h2>
  <p>${L(c, `সিভি, ছবি ও সনদের কপি ${site.email} ঠিকানায় পাঠান। ইমেইলের বিষয়ে পদের নাম লিখুন।`, `Send your CV, photo and certificates to ${site.email}. Put the role name in the subject line.`)}</p></div>
  <div class="prose"><h2>${L(c, 'আমরা যা দিই', 'What we offer')}</h2>
  <ul class="checks">${[L(c, 'সময়মতো বেতন ও উৎসব ভাতা', 'Salary on time and festival bonus'), L(c, 'সাইটে থাকা-খাওয়ার ব্যবস্থা', 'Food and lodging on site'), L(c, 'নিরাপত্তা সরঞ্জাম ও প্রশিক্ষণ', 'Safety gear and training')].map((x) => `<li>${icon('check')}${x}</li>`).join('')}</ul></div>
</div></section>`;
  return { title: L(c, 'ক্যারিয়ার', 'Careers'), desc: L(c, 'ন্যায্য বাজার লিমিটেডে চাকরির সুযোগ।', 'Job openings at Nyajjo Bazar Limited.'), body };
}

/** @returns {PageOut} */
export function contact(/** @type {Ctx} */ c) {
  const f = ui[c.lang].form;
  const field = (/** @type {string} */ id, /** @type {string} */ label, /** @type {string} */ input, /** @type {string} */ hint = '') =>
    `<div class="field"><label for="${id}">${label}${hint ? ` <span>(${hint})</span>` : ''}</label>${input}<p class="ferr" id="${id}-e" hidden></p></div>`;
  const ts = c.mode === 'live' ? `<div class="cf-turnstile" data-sitekey="${turnstileSiteKey}" data-language="${c.lang}"></div>` : '';
  const body = `${pageHead(L(c, 'যোগাযোগ', 'Contact'), L(c, 'প্রকল্প, দরপত্র, সরবরাহ বা চাকরি, যেকোনো বিষয়ে লিখুন বা ফোন করুন।', 'Write or call about a project, tender, supply or job.'))}
<section class="band"><div class="wrap cgrid">
  <form class="cform" id="cform" novalidate>
    <div class="frow">
      ${field('f-name', f.name, '<input id="f-name" name="name" autocomplete="name" required maxlength="80">')}
      ${field('f-org', f.org, '<input id="f-org" name="org" autocomplete="organization" maxlength="120">', f.optional)}
    </div>
    <div class="frow">
      ${field('f-phone', f.phone, '<input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="16">')}
      ${field('f-email', f.email, '<input id="f-email" name="email" type="email" autocomplete="email" maxlength="120">', f.optional)}
    </div>
    ${field('f-topic', f.topic, `<select id="f-topic" name="topic">${f.topics.map((x) => `<option>${esc(x)}</option>`).join('')}</select>`)}
    ${field('f-msg', f.message, '<textarea id="f-msg" name="message" rows="6" required maxlength="2000"></textarea>')}
    <input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    ${ts}
    <button class="btn" type="submit">${f.send}</button>
    <p class="fstatus" role="status" aria-live="polite"></p>
  </form>
  <aside>${contactList(c)}</aside>
</div></section>
<section class="band soft"><div class="wrap split">${mapBlock(c)}<div><h2>${L(c, 'সাধারণ প্রশ্ন', 'Common questions')}</h2>${faqList(c)}</div></div></section>`;
  return {
    title: L(c, 'যোগাযোগ', 'Contact'),
    desc: L(c, 'ন্যায্য বাজার লিমিটেডের ঠিকানা, ফোন, ইমেইল ও ম্যাপ।', 'Address, phone, e-mail and map for Nyajjo Bazar Limited.'),
    body,
  };
}

/** @returns {PageOut} */
export function privacy(/** @type {Ctx} */ c) {
  const items =
    c.lang === 'bn'
      ? [
          [
            'আমরা কী তথ্য নিই',
            'যোগাযোগ ফর্ম, কাজের প্রস্তাব, লাইভ প্রশ্ন আর অভিযোগ বাক্সে আপনি যা লেখেন, শুধু সেটুকু। এর বাইরে কোনো ট্র্যাকিং কুকি বা বিজ্ঞাপন সেবা ব্যবহার করি না।',
          ],
          ['কেন নিই', 'আপনার প্রশ্নের উত্তর দিতে, কাজ নিয়ে যোগাযোগ করতে আর অভিযোগের তদন্ত করে আপনাকে জানাতে।'],
          [
            'অভিযোগকারীর তথ্য',
            'অভিযোগকারীর নাম, ঠিকানা, মোবাইল নম্বর ও অভিযোগের বিবরণ সার্ভারে এনক্রিপ্ট করে রাখা হয়। শুধু অভিযোগ দেখার দায়িত্বে থাকা কর্মকর্তা তা দেখতে পারেন। যার বিরুদ্ধে অভিযোগ, তাকে বা অন্য কাউকে অভিযোগকারীর পরিচয় জানানো হয় না। কেবল আদালত বা আইন প্রয়োগকারী সংস্থা আইন অনুযায়ী চাইলে তা দিতে আমরা বাধ্য।',
          ],
          [
            'লাইভ প্রশ্ন',
            'প্রশ্ন করতে নাম আর মোবাইল নম্বর লাগে, যাতে উত্তর হারিয়ে না যায় আর দরকারে ফোন করা যায়। চ্যাট চালিয়ে যেতে আপনার ব্রাউজারে একটি গোপন চাবি রাখা হয়, সার্ভারে থাকে শুধু তার হ্যাশ। প্রশ্ন আর উত্তর শুধু আমাদের কর্মকর্তা দেখেন।',
          ],
          ['কতদিন রাখি', 'বার্তা, লাইভ প্রশ্ন ও কাজের প্রস্তাব সর্বোচ্চ ১২ মাস রাখা হয়। অভিযোগ নিষ্পত্তির পর সর্বোচ্চ ২৪ মাস রাখা হয়, তারপর মুছে ফেলা হয়।'],
          ['আপনার অধিকার', 'আপনার পাঠানো তথ্য দেখতে বা মুছতে চাইলে অফিসিয়াল ইমেইলে লিখুন।'],
        ]
      : [
          [
            'What we collect',
            'Only what you type in the contact form, the work offer form, the live questions box and the complaint box. We use no tracking cookies or advertising services.',
          ],
          ['Why', 'To answer your question, contact you about work, and investigate complaints and tell you the outcome.'],
          [
            'Complainants',
            'The name, address, mobile number and complaint text are stored encrypted. Only the officer who handles complaints can see them. The person complained about, and anyone else, is never told who complained. The only exception is a court or law enforcement agency asking under the law.',
          ],
          [
            'Live questions',
            'We ask for your name and mobile so a reply is never lost and we can call back. A private key in your browser keeps the chat going; the server keeps only its hash. Only our staff read the questions and answers.',
          ],
          [
            'How long',
            'Messages, live questions and work offers are kept for up to 12 months. Complaints are kept for up to 24 months after they are resolved, then deleted.',
          ],
          ['Your rights', 'E-mail us to see or delete the information you sent.'],
        ];
  const body = `${pageHead(L(c, 'গোপনীয়তা নীতি', 'Privacy policy'), L(c, 'আপনার তথ্য কীভাবে ব্যবহার ও সুরক্ষিত হয়।', 'How your information is used and protected.'))}
<section class="band"><div class="wrap prose narrow">${items.map(([h, p]) => `<h2>${h}</h2><p>${p}</p>`).join('')}</div></section>`;
  return {
    title: L(c, 'গোপনীয়তা নীতি', 'Privacy policy'),
    desc: L(c, 'ন্যায্য বাজার লিমিটেডের গোপনীয়তা নীতি।', 'Privacy policy of Nyajjo Bazar Limited.'),
    body,
  };
}

/** @returns {PageOut} */
export function notFound(/** @type {Ctx} */ c) {
  const body = `<section class="band nf"><div class="wrap">
  <h1>${L(c, 'পেজটি পাওয়া যায়নি', 'Page not found')}</h1>
  <p class="lead">${L(c, 'ঠিকানাটি ভুল হতে পারে বা পেজটি সরানো হয়েছে। নিচের লিংক থেকে চালিয়ে যান।', 'The address may be wrong or the page has moved. Continue from a link below.')}</p>
  <div class="ctas"><a class="btn" href="${href(c, 'home')}">${L(c, 'হোম পেজে যান', 'Go to the home page')}</a><a class="btn ghost" href="${href(c, 'contact')}">${ui[c.lang].contactUs}</a></div>
</div></section>`;
  return { title: L(c, 'পাওয়া যায়নি', 'Not found'), desc: '', body };
}

/** @returns {PageOut} */
export function calendar(/** @type {Ctx} */ c) {
  const lang = c.lang;
  const byDate = new Map();
  for (const h of holidays2027) byDate.set(h.date, [...(byDate.get(h.date) ?? []), h]);
  const total = holidays2027.length;
  const gen = holidays2027.filter((h) => h.type === 'gen').length;
  const onWeekend = holidays2027.filter((h) => isWeekend(h.date)).length;
  const typeLabel = { gen: L(c, 'সাধারণ ছুটি', 'General holiday'), exec: L(c, 'নির্বাহী আদেশে ছুটি', 'Executive-order holiday') };
  const order = [6, 0, 1, 2, 3, 4, 5]; // Saturday first, as on Bangladeshi wall calendars
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');

  const month = (/** @type {number} */ m) => {
    const first = weekday(`2027-${pad(m + 1)}-01`);
    const days = new Date(Date.UTC(2027, m + 1, 0)).getUTCDate();
    const lead = order.indexOf(first);
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push('<td></td>');
    for (let d = 1; d <= days; d++) {
      const iso = `2027-${pad(m + 1)}-${pad(d)}`;
      const hs = byDate.get(iso);
      const wk = isWeekend(iso) ? ' wk' : '';
      if (hs) {
        const cls = hs.some((/** @type {any} */ h) => h.type === 'gen') ? 'h-gen' : 'h-exec';
        const names = hs.map((/** @type {any} */ h) => h.name[lang]).join(', ');
        cells.push(
          `<td class="${cls}${wk}" data-date="${iso}"><a href="#h-${iso}" title="${esc(names)}" aria-label="${esc(`${fmtDate(iso, lang)}, ${dayNames[lang][weekday(iso)]}: ${names}`)}">${num(d, lang)}</a></td>`,
        );
      } else cells.push(`<td class="${wk.trim()}" data-date="${iso}"><span>${num(d, lang)}</span></td>`);
    }
    while (cells.length % 7) cells.push('<td></td>');
    const rows = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(`<tr>${cells.slice(i, i + 7).join('')}</tr>`);
    const count = holidays2027.filter((h) => Number(h.date.slice(5, 7)) === m + 1).length;
    return `<article class="month" id="m-${m + 1}">
  <header><h3>${monthNames[lang][m]} ${num(2027, lang)}</h3>${count ? `<span>${num(count, lang)} ${L(c, 'দিন ছুটি', count > 1 ? 'holidays' : 'holiday')}</span>` : ''}</header>
  <table><thead><tr>${order.map((w) => `<th scope="col" class="${w === 5 || w === 6 ? 'wk' : ''}"><abbr title="${dayNames[lang][w]}">${dayShort[lang][w]}</abbr></th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>
</article>`;
  };

  const list = monthNames[lang]
    .map((mn, m) => {
      const hs = holidays2027.filter((h) => Number(h.date.slice(5, 7)) === m + 1);
      if (!hs.length) return '';
      return `<li class="hm"><h3>${mn}</h3><ul>${hs
        .map((h) => {
          const d = Number(h.date.slice(8));
          return `<li class="hi t-${h.type}" id="h-${h.date}${h.type === 'exec' && byDate.get(h.date).length > 1 ? '-b' : ''}" data-type="${h.type}" data-date="${h.date}">
  <span class="hd"><b>${num(d, lang)}</b><small>${dayShort[lang][weekday(h.date)]}</small></span>
  <span class="hn"><span>${esc(h.name[lang])}${h.moon ? '<sup title="' + L(c, 'চাঁদ দেখার উপর নির্ভরশীল', 'Depends on moon sighting') + '">*</sup>' : ''}</span><small>${typeLabel[h.type]}${isWeekend(h.date) ? L(c, ', সাপ্তাহিক ছুটির দিনে', ', falls on a weekend') : ''}</small></span>
</li>`;
        })
        .join('')}</ul></li>`;
    })
    .join('');

  const stats = [
    [num(total, lang), L(c, 'মোট ছুটি', 'Holidays in all')],
    [num(gen, lang), typeLabel.gen],
    [num(total - gen, lang), typeLabel.exec],
    [num(onWeekend, lang), L(c, 'শুক্র-শনিবারে পড়েছে', 'Fall on Fri or Sat')],
  ];
  const body = `${pageHead(
    L(c, 'সরকারি ছুটির ক্যালেন্ডার ২০২৭', 'Government holiday calendar 2027'),
    L(c, 'অফিস বন্ধের দিনগুলো আগে থেকে জেনে প্রকল্প ও দরপত্রের সময়সূচি ঠিক করুন।', 'Plan project and tender schedules around the days offices are closed.'),
  )}
<section class="band calpage"><div class="wrap">
  <ul class="calstats">${stats.map(([n, l]) => `<li><b>${n}</b><span>${l}</span></li>`).join('')}</ul>
  <p class="next-hol" data-next-holiday hidden></p>
  <div class="legend" aria-hidden="true"><span class="lg gen"></span>${typeLabel.gen}<span class="lg exec"></span>${typeLabel.exec}<span class="lg wk"></span>${L(c, 'সাপ্তাহিক ছুটি (শুক্র ও শনি)', 'Weekend (Fri and Sat)')}<span class="lg today"></span>${L(c, 'আজ', 'Today')}</div>
  <div class="calgrid">
    <h2 class="vh">${L(c, '২০২৭ সালের ১২ মাস', 'The 12 months of 2027')}</h2>
    <div class="months">${monthNames[lang].map((_, m) => month(m)).join('')}</div>
    <aside class="hlist" aria-label="${L(c, 'ছুটির তালিকা', 'Holiday list')}">
      <div class="chips" role="group" aria-label="${L(c, 'ছুটির ধরন', 'Holiday type')}" data-hfilter>
        <button type="button" data-type="all" aria-pressed="true">${L(c, 'সব', 'All')}</button><button type="button" data-type="gen" aria-pressed="false">${typeLabel.gen}</button><button type="button" data-type="exec" aria-pressed="false">${typeLabel.exec}</button>
      </div>
      <ol class="hgroups">${list}</ol>
    </aside>
  </div>
  <div class="calnotes">
    <p><sup>*</sup> ${L(c, 'চাঁদ দেখার উপর নির্ভরশীল। তারিখ এক দিন আগে বা পরে হতে পারে।', 'Depends on the moon sighting. The date may shift by a day.')}</p>
    <p>${esc(optionalNote[lang])}</p>
    <p>${L(c, 'সূত্র', 'Source')}: ${esc(holidaySource[lang])}</p>
  </div>
</div></section>`;
  return {
    title: L(c, 'ছুটির ক্যালেন্ডার ২০২৭', 'Holiday calendar 2027'),
    desc: L(
      c,
      'বাংলাদেশ সরকারের ২০২৭ সালের সরকারি ছুটির ক্যালেন্ডার, ২৯ দিনের তালিকা তারিখ ও বারসহ।',
      'Bangladesh government holiday calendar 2027, all 29 holidays with dates and weekdays.',
    ),
    body,
  };
}
