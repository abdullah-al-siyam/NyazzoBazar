// @ts-check
/**
 * Admin panel. One role only: the admin. There is no role picker anywhere on the site.
 *  - live: Cloudflare Access has already checked the admin e-mail with a one-time code before
 *          this page loads; every API call is checked again on the server.
 *  - demo: the same e-mail + code steps run in the browser. Only a SHA-256 hash of the admin
 *          e-mail is in the page, and the page never says which e-mails are allowed.
 */
import { createStore, today } from './store.js';
import { services, projectStatus, noticeCategories } from '../../shared/content.js';
import {
  complaintStatus,
  complaintTypes,
  updateChannels,
  orgTypes,
  workKinds,
  budgets,
  startTimes,
  replyWays,
  updateMessage,
  youtubeId,
  toAscii,
  normPhone,
  PHONE_RE,
  EMAIL_RE,
} from '../../shared/forms.js';
import { fmtDate, bnNum } from '../../shared/i18n.js';
import { milestoneStates, pct, timeShare, taka } from '../../shared/progress.js';
import { esc } from '../../shared/render.js';
import { icon } from '../../shared/icons.js';
import { demoAdminCode, site } from '../../shared/config.js';
import { wireThemeToggle } from './theme-toggle.js';

const meta = (/** @type {string} */ n) => document.querySelector(`meta[name="${n}"]`)?.getAttribute('content') ?? '';
const mode = /** @type {'live'|'demo'} */ (meta('nb-mode') === 'live' ? 'live' : 'demo');
const store = createStore(mode, meta('nb-root'));
const $ = (/** @type {string} */ s, /** @type {ParentNode} */ el = document) => /** @type {HTMLElement} */ (el.querySelector(s));
const $$ = (/** @type {string} */ s, /** @type {ParentNode} */ el = document) => /** @type {HTMLElement[]} */ ([...el.querySelectorAll(s)]);
const SESSION = 'nb-admin-session';

const COLS = /** @type {const} */ (['notices', 'projects', 'videos', 'clients', 'complaints', 'enquiries', 'messages', 'chats']);
/** @type {Record<typeof COLS[number], any[]>} */
const state = { notices: [], projects: [], videos: [], clients: [], complaints: [], enquiries: [], messages: [], chats: [] };

/* ---------- Toast ---------- */
let toastTimer = 0;
function toast(/** @type {string} */ text, bad = false) {
  const el = $('#toast');
  el.textContent = text;
  el.className = `toast${bad ? ' bad' : ''}`;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.hidden = true), 3200);
}

/* ---------- Sign-in (demo only; the live site uses Cloudflare Access) ---------- */
async function sha256(/** @type {string} */ s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function demoLogin() {
  const s1 = /** @type {HTMLFormElement} */ ($('#step1'));
  const s2 = /** @type {HTMLFormElement} */ ($('#step2'));
  const email = /** @type {HTMLInputElement} */ ($('#a-email'));
  const code = /** @type {HTMLInputElement} */ ($('#a-code'));
  let allowed = false;
  let fails = 0;
  let lockUntil = 0;
  const err = (/** @type {string} */ id, /** @type {string} */ msg) => {
    const p = $(`#${id}-e`);
    p.textContent = msg;
    p.hidden = !msg;
    $(`#${id}`).setAttribute('aria-invalid', msg ? 'true' : 'false');
  };
  s1.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = email.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return err('a-email', 'সঠিক ইমেইল ঠিকানা লিখুন।');
    err('a-email', '');
    allowed = (await sha256(v)) === meta('nb-h');
    // Same answer for every address, so the page never reveals which e-mail is the admin's.
    $('#a-sent').textContent = `${v} যদি অনুমোদিত অ্যাডমিন ইমেইল হয়, তাহলে সেখানে একটি ৬ সংখ্যার কোড পাঠানো হয়েছে। কোডটি ১০ মিনিট কার্যকর থাকে।`;
    s1.hidden = true;
    s2.hidden = false;
    code.value = '';
    code.focus();
    history.pushState({ nbStep: 2 }, '');
  });
  // Back (or "change e-mail") returns to the e-mail step.
  const toStep1 = () => {
    if ($('#app').hidden === false) return;
    s2.hidden = true;
    s1.hidden = false;
    email.focus();
  };
  addEventListener('popstate', () => !history.state?.nbStep && toStep1());
  $('#a-back').addEventListener('click', () => (history.state?.nbStep ? history.back() : toStep1()));
  s2.addEventListener('submit', (e) => {
    e.preventDefault();
    if (Date.now() < lockUntil) return err('a-code', 'অনেকবার ভুল হয়েছে। ১ মিনিট পর আবার চেষ্টা করুন।');
    if (allowed && code.value.trim() === demoAdminCode) {
      try {
        sessionStorage.setItem(SESSION, '1');
      } catch {
        /* storage unavailable: session lasts until reload */
      }
      err('a-code', '');
      start('ডেমো অ্যাডমিন');
      return;
    }
    fails++;
    if (fails >= 5) {
      lockUntil = Date.now() + 60_000;
      fails = 0;
    }
    err('a-code', 'কোড বা ইমেইল সঠিক নয়। আবার চেষ্টা করুন।');
  });
  email.focus();
}

/* ---------- Back button ----------
 * Each admin section is a history step (#notices, #complaints ...), and so is every open dialog.
 * Back therefore returns to the previous section or closes the dialog, never to the sign-in page.
 */
const views = ['dash', 'notices', 'projects', 'videos', 'clients', 'chats', 'complaints', 'enquiries', 'messages'];
function show(/** @type {string} */ v, push = false) {
  if (!views.includes(v)) v = 'dash';
  if (v !== 'chats') closeThread(false);
  for (const p of $$('[data-panel]')) p.hidden = p.dataset.panel !== v;
  for (const b of $$('.snav button')) {
    if (b.dataset.view === v) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  if (location.hash !== `#${v}`) {
    if (push) history.pushState(null, '', `#${v}`);
    else history.replaceState(history.state, '', `#${v}`);
  }
  $('#amain').focus();
}

/** Open a dialog as a history step. Closing it any way (button, Esc, Back) keeps history in step. */
function openModal(/** @type {HTMLDialogElement} */ d) {
  d.showModal();
  history.pushState({ nbDlg: d.id }, '');
  d.addEventListener(
    'close',
    () => {
      if (history.state?.nbDlg === d.id) history.back();
    },
    { once: true },
  );
}
addEventListener('popstate', () => {
  for (const d of /** @type {HTMLDialogElement[]} */ ($$('dialog[open]'))) if (history.state?.nbDlg !== d.id) d.close();
});

/* ---------- Labels ---------- */
const catLabel = (/** @type {string} */ id) => /** @type {any} */ (noticeCategories)[id]?.bn ?? id;
const svcLabel = (/** @type {string} */ id) => services.find((s) => s.id === id)?.title.bn ?? id;
const statusLabel = (/** @type {string} */ id) => /** @type {any} */ (projectStatus)[id]?.bn ?? id;
const optLabel = (/** @type {Array<[string, any]>} */ list, /** @type {string} */ id) => list.find(([k]) => k === id)?.[1].bn ?? id;
const cStatus = (/** @type {string} */ id) => (complaintStatus[id] ?? complaintStatus.received).bn;
const projectName = (/** @type {string} */ id) => state.projects.find((p) => p.id === id)?.title?.bn ?? '';
const newest = (/** @type {any} */ a, /** @type {any} */ b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

const actions = (/** @type {string} */ col, /** @type {string} */ id, extra = '') =>
  `<td class="acts-c">${extra}<button type="button" class="ib" data-edit="${col}" data-id="${esc(id)}" aria-label="সম্পাদনা">${icon('wrench')}</button><button type="button" class="ib del" data-del="${col}" data-id="${esc(id)}" aria-label="মুছুন">${icon('close')}</button></td>`;
const toggle = (/** @type {string} */ col, /** @type {string} */ id, /** @type {string} */ key, /** @type {boolean} */ on, /** @type {string} */ label) =>
  `<label class="sw"><input type="checkbox" data-col="${col}" data-toggle="${key}" data-id="${esc(id)}" ${on ? 'checked' : ''}><span aria-hidden="true"></span><span class="vh">${label}</span></label>`;
const emptyRow = (/** @type {number} */ cols, /** @type {string} */ text) => `<tr><td colspan="${cols}" class="none">${text}</td></tr>`;

/* ---------- Tables ---------- */
function renderNotices() {
  const rows = [...state.notices].sort(newest);
  $('#t-notices').innerHTML = rows.length
    ? rows
        .map(
          (n) => `<tr>
  <td data-l="তারিখ">${esc(fmtDate(n.date, 'bn'))}</td>
  <td data-l="শিরোনাম"><b>${esc(n.title?.bn)}</b>${n.title?.en ? `<small>${esc(n.title.en)}</small>` : ''}</td>
  <td data-l="বিভাগ">${esc(catLabel(n.category))}</td>
  <td data-l="টিকারে">${toggle('notices', n.id, 'ticker', !!n.ticker, 'টিকারে দেখাবে')}</td>
  <td data-l="হাইলাইট">${toggle('notices', n.id, 'highlight', !!n.highlight, 'হাইলাইটে দেখাবে')}</td>
  ${actions('notices', n.id)}
</tr>`,
        )
        .join('')
    : emptyRow(6, 'এখনো কোনো বিজ্ঞপ্তি নেই। "নতুন বিজ্ঞপ্তি" চেপে প্রথমটি যোগ করুন।');
}

function renderProjects() {
  $('#t-projects').innerHTML = state.projects.length
    ? state.projects
        .map(
          (p) => `<tr>
  <td data-l="প্রকল্প"><b>${esc(p.title?.bn)}</b>${p.title?.en ? `<small>${esc(p.title.en)}</small>` : ''}</td>
  <td data-l="বিভাগ">${esc(svcLabel(p.category))}</td>
  <td data-l="অবস্থা"><span class="tag st-${esc(p.status)}">${esc(statusLabel(p.status))}</span></td>
  <td data-l="অগ্রগতি"><div class="pg sm"><progress max="100" value="${pct(p.progress)}" aria-label="অগ্রগতি">${pct(p.progress)}%</progress><b>${bnNum(pct(p.progress))}%</b></div></td>
  <td data-l="স্থান">${esc(p.location?.bn)}</td>
  ${actions('projects', p.id, `<button type="button" class="btn sm" data-prog="${esc(p.id)}">${icon('clock')}অগ্রগতি</button>`)}
</tr>`,
        )
        .join('')
    : emptyRow(6, 'এখনো কোনো প্রকল্প নেই। "নতুন প্রকল্প" চেপে যোগ করুন।');
}

function renderVideos() {
  const rows = [...state.videos].sort(newest);
  $('#t-videos').innerHTML = rows.length
    ? rows
        .map(
          (v) => `<tr>
  <td data-l="শিরোনাম"><b>${esc(v.title?.bn)}</b>${v.title?.en ? `<small>${esc(v.title.en)}</small>` : ''}</td>
  <td data-l="প্রকল্প">${esc(projectName(v.project)) || '<span class="muted">কোনো প্রকল্প নয়</span>'}</td>
  <td data-l="উৎস">${v.kind === 'file' ? 'আপলোড করা ফাইল' : `<a href="https://www.youtube.com/watch?v=${esc(v.src)}" target="_blank" rel="noopener noreferrer">YouTube</a>`}</td>
  <td data-l="তারিখ">${esc(fmtDate(v.date, 'bn'))}</td>
  <td data-l="ওয়েবসাইটে">${toggle('videos', v.id, 'published', !!v.published, 'ওয়েবসাইটে দেখাবে')}</td>
  ${actions('videos', v.id)}
</tr>`,
        )
        .join('')
    : emptyRow(6, 'এখনো কোনো ভিডিও নেই। সাইটের কাজের ভিডিও YouTube-এ তুলে "নতুন ভিডিও" চেপে লিংক দিন।');
}

function renderClients() {
  $('#t-clients').innerHTML = state.clients.length
    ? state.clients
        .map(
          (x) => `<tr>
  <td data-l="নাম"><b>${esc(x.name?.bn)}</b>${x.name?.en ? `<small>${esc(x.name.en)}</small>` : ''}</td>
  <td data-l="ধরন">${esc(optLabel(orgTypes, x.type))}</td>
  <td data-l="যোগাযোগ">${esc(x.person)}${x.phone ? `<small><a href="tel:${esc(x.phone)}">${esc(bnNum(x.phone))}</a></small>` : ''}</td>
  <td data-l="সাল">${x.since ? esc(bnNum(x.since)) : ''}</td>
  <td data-l="ওয়েবসাইটে">${toggle('clients', x.id, 'public', !!x.public, 'ওয়েবসাইটে নাম দেখাবে')}</td>
  ${actions('clients', x.id)}
</tr>`,
        )
        .join('')
    : emptyRow(6, 'এখনো কোনো ক্লায়েন্ট নেই। "নতুন ক্লায়েন্ট" চেপে যোগ করুন।');
}

/* ---------- Inboxes ---------- */
const contactLinks = (/** @type {any} */ m) =>
  `<a href="tel:${esc(m.phone)}">${icon('phone')}${esc(bnNum(m.phone))}</a><a href="https://wa.me/88${esc(m.phone)}" target="_blank" rel="noopener noreferrer">${icon('chat')}হোয়াটসঅ্যাপ</a>${m.email ? `<a href="mailto:${esc(m.email)}">${icon('mail')}${esc(m.email)}</a>` : ''}`;
const readBtn = (/** @type {string} */ col, /** @type {any} */ m) =>
  `<button type="button" class="btn sm ghost" data-read="${esc(m.id)}" data-col="${col}">${m.read ? 'অপঠিত করুন' : 'পড়া হয়েছে'}</button>`;
const delBtn = (/** @type {string} */ col, /** @type {any} */ m, /** @type {string} */ label) =>
  `<button type="button" class="ib del" data-del="${col}" data-id="${esc(m.id)}" aria-label="${label}">${icon('close')}</button>`;

function msgCard(/** @type {any} */ m) {
  return `<article class="msg${m.read ? '' : ' unread'}">
  <div class="mh"><div><b>${esc(m.name)}</b>${m.org ? `<span>${esc(m.org)}</span>` : ''}</div><time datetime="${esc(m.date)}">${esc(fmtDate(m.date, 'bn'))}</time></div>
  <p class="mt">${esc(m.topic)}</p>
  <p>${esc(m.message)}</p>
  <div class="mf">${contactLinks(m)}<span class="sp"></span>${readBtn('messages', m)}${delBtn('messages', m, 'বার্তা মুছুন')}</div>
</article>`;
}

function enqCard(/** @type {any} */ e) {
  const row = (/** @type {string} */ k, /** @type {string} */ v) => (v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '');
  return `<article class="msg${e.read ? '' : ' unread'}">
  <div class="mh"><div><b>${esc(e.org)}</b><span>${esc(optLabel(orgTypes, e.orgType))}</span></div><time datetime="${esc(e.date)}">${esc(fmtDate(e.date, 'bn'))}</time></div>
  <p class="mt">${esc(optLabel(workKinds, e.work))}, ${esc(e.place)}</p>
  <dl class="kv">${row('যোগাযোগকারী', [e.person, e.designation].filter(Boolean).join(', '))}${row('আনুমানিক মূল্য', optLabel(budgets, e.budget))}${row('শুরু', optLabel(startTimes, e.start))}${row('দরপত্র', e.tenderRef)}${row('উত্তর দিন', optLabel(replyWays, e.reply))}${e.docs ? row('কাগজপত্র', 'প্রতিষ্ঠানের কাগজপত্র চেয়েছেন') : ''}</dl>
  <p>${esc(e.details)}</p>
  <div class="mf">${contactLinks(e)}<span class="sp"></span>${readBtn('enquiries', e)}${delBtn('enquiries', e, 'প্রস্তাব মুছুন')}</div>
</article>`;
}

function cmpCard(/** @type {any} */ k) {
  return `<article class="msg cmp${k.read ? '' : ' unread'}" data-status="${esc(k.status)}">
  <div class="mh"><div><b class="code">${esc(k.code)}</b><span class="tag cs-${esc(k.status)}">${esc(cStatus(k.status))}</span></div><time datetime="${esc(k.date)}">${esc(fmtDate(k.date, 'bn'))}</time></div>
  <p class="mt">${esc(optLabel(complaintTypes, k.type))}। অভিযুক্ত: ${esc(k.accused)}${k.role ? `, ${esc(k.role)}` : ''}</p>
  <p>${esc(String(k.details ?? '').slice(0, 180))}${String(k.details ?? '').length > 180 ? '...' : ''}</p>
  <div class="mf"><span class="sp"></span><button type="button" class="btn sm" data-cmp="${esc(k.id)}">বিস্তারিত ও হালনাগাদ</button></div>
</article>`;
}

let cmpFilter = 'all';
function renderInbox() {
  const none = (/** @type {string} */ t) => `<p class="none">${t}</p>`;
  const msgs = [...state.messages].sort(newest);
  const enqs = [...state.enquiries].sort(newest);
  const cmps = [...state.complaints].sort(newest);
  $('#msgs').innerHTML = msgs.length ? msgs.map(msgCard).join('') : none('এখনো কোনো বার্তা আসেনি। ওয়েবসাইটের যোগাযোগ ফর্ম থেকে পাঠানো বার্তা এখানে দেখাবে।');
  $('#dash-msgs').innerHTML = msgs.length ? msgs.slice(0, 3).map(msgCard).join('') : none('কোনো বার্তা নেই।');
  $('#enqs').innerHTML = enqs.length ? enqs.map(enqCard).join('') : none('এখনো কোনো কাজের প্রস্তাব আসেনি। "কাজ দিন" পেজ থেকে পাঠানো প্রস্তাব এখানে দেখাবে।');
  const newEnq = enqs.filter((e) => !e.read);
  $('#dash-enqs').innerHTML = newEnq.length ? newEnq.slice(0, 3).map(enqCard).join('') : none('নতুন কোনো প্রস্তাব নেই।');
  const shown = cmps.filter((k) => cmpFilter === 'all' || k.status === cmpFilter);
  $('#cmps').innerHTML = shown.length ? shown.map(cmpCard).join('') : none(cmps.length ? 'এই অবস্থায় কোনো অভিযোগ নেই।' : 'এখনো কোনো অভিযোগ আসেনি।');
  const newCmp = cmps.filter((k) => !k.read);
  $('#dash-cmps').innerHTML = newCmp.length ? newCmp.slice(0, 3).map(cmpCard).join('') : none('নতুন কোনো অভিযোগ নেই।');
  $('#cfilter').innerHTML = [['all', 'সব'], ...Object.entries(complaintStatus).map(([k, v]) => [k, v.bn])]
    .map(
      ([k, l]) =>
        `<button type="button" data-cf="${k}" aria-pressed="${k === cmpFilter}">${esc(l)} <em>${bnNum(k === 'all' ? cmps.length : cmps.filter((x) => x.status === k).length)}</em></button>`,
    )
    .join('');
}

/* ---------- Live questions (chat) ----------
 * The list and an open conversation refresh every few seconds while the panel is on screen.
 * Opening a conversation is a history step, so Back returns to the list.
 */
/** @type {string} */
let threadId = '';
let threadSig = '';
const sqlTime = (/** @type {string} */ at) => {
  const d = new Date(`${String(at).replace(' ', 'T')}Z`);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }) === d.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
  return d
    .toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka', hour: 'numeric', minute: '2-digit', ...(today ? {} : { day: 'numeric', month: 'short' }) })
    .replace('AM', 'পূর্বাহ্ণ')
    .replace('PM', 'অপরাহ্ণ');
};
const waiting = (/** @type {any} */ c) => c.status === 'open' && c.lastFrom === 'visitor';

function chatRow(/** @type {any} */ c) {
  return `<button type="button" class="crow${c.unread ? ' new' : ''}${c.id === threadId ? ' on' : ''}" data-chat="${esc(c.id)}">
  <span class="cr-top"><b>${esc(c.name)}</b><time>${esc(sqlTime(c.last))}</time></span>
  <span class="cr-txt">${c.lastFrom === 'admin' ? 'আপনি: ' : ''}${esc(c.lastText)}</span>
  <span class="cr-tags">${c.status === 'closed' ? '<i class="tag">শেষ</i>' : waiting(c) ? '<i class="tag warn">উত্তর বাকি</i>' : '<i class="tag ok">উত্তর দেওয়া</i>'}${c.unread ? `<em>${bnNum(c.unread)}</em>` : ''}</span>
</button>`;
}

function renderChats() {
  const list = state.chats;
  $('#clist').innerHTML = list.length
    ? list.map(chatRow).join('')
    : '<p class="none">এখনো কোনো প্রশ্ন আসেনি। ওয়েবসাইটের "প্রশ্ন করুন" বাটন থেকে আসা প্রশ্ন এখানে দেখাবে।</p>';
  const wait = list.filter(waiting);
  $('#dash-chats').innerHTML = wait.length ? wait.slice(0, 4).map(chatRow).join('') : '<p class="none">উত্তরের অপেক্ষায় কোনো প্রশ্ন নেই।</p>';
}

async function openThread(/** @type {string} */ id, push = true) {
  if (push && threadId !== id) history.pushState({ nbChat: id }, '', '#chats');
  threadId = id;
  threadSig = '';
  $('.chatadm').classList.add('reading');
  $('#cthread').hidden = false;
  for (const b of $$('.crow')) b.classList.toggle('on', b.dataset.chat === id);
  await refreshThread(true);
  /** @type {HTMLTextAreaElement} */ ($('#cth-text')).focus();
}

function closeThread(/** @type {boolean} */ viaHistory) {
  if (!threadId) return;
  if (viaHistory && history.state?.nbChat) return history.back();
  threadId = '';
  $('#cthread').hidden = true;
  $('.chatadm').classList.remove('reading');
  for (const b of $$('.crow.on')) b.classList.remove('on');
}

async function refreshThread(first = false) {
  if (!threadId) return;
  const id = threadId;
  /** @type {any} */
  let r;
  try {
    r = await store.chatThread(id);
  } catch (e) {
    if (/** @type {any} */ (e)?.status === 404) {
      toast('চ্যাটটি আর নেই।', true);
      closeThread(true);
    }
    return;
  }
  if (id !== threadId) return;
  const sig = `${r.chat.status}|${r.messages.length}`;
  if (sig === threadSig && !first) return;
  threadSig = sig;
  const c = r.chat;
  const phone = String(c.phone ?? '').replace(/\D/g, '');
  $('#cth-name').textContent = c.name;
  $('#cth-meta').textContent = `${bnNum(c.phone)}, ${c.lang === 'en' ? 'ইংরেজি পেজ' : 'বাংলা পেজ'}, ${c.page}`;
  $('#cth-acts').innerHTML =
    `<a class="ib" href="tel:+88${phone}" aria-label="ফোন করুন">${icon('phone')}</a><a class="ib" href="https://wa.me/88${phone}" target="_blank" rel="noopener noreferrer" aria-label="হোয়াটসঅ্যাপে লিখুন">${icon('chat')}</a>${
      c.status === 'open' ? `<button type="button" class="btn sm ghost" data-chat-close="${esc(c.id)}">চ্যাট শেষ করুন</button>` : ''
    }<button type="button" class="ib del" data-del="chats" data-id="${esc(c.id)}" aria-label="চ্যাট মুছুন">${icon('close')}</button>`;
  const body = $('#cth-body');
  body.innerHTML = r.messages
    .map(
      (/** @type {any} */ m) =>
        `<div class="msg ${m.sender === 'admin' ? 'me' : 'them'}"><small>${m.sender === 'admin' ? 'আপনি' : esc(c.name)}, ${esc(sqlTime(m.at))}</small><p>${esc(m.text)}</p></div>`,
    )
    .join('');
  body.scrollTop = body.scrollHeight;
  $('#cth-form').hidden = c.status !== 'open';
  $('#cth-closed').hidden = c.status === 'open';
  const row = state.chats.find((x) => x.id === id);
  if (row && row.unread) {
    row.unread = 0;
    renderChats();
    renderDash();
  }
}

async function refreshChats() {
  try {
    const list = await store.list('chats');
    if (JSON.stringify(list) !== JSON.stringify(state.chats)) {
      state.chats = list;
      renderChats();
      renderDash();
    }
    await refreshThread();
  } catch {
    /* next round will try again */
  }
}

function wireChats() {
  $('#cth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const ta = /** @type {HTMLTextAreaElement} */ ($('#cth-text'));
    const text = ta.value.trim();
    if (!text || !threadId) return;
    const btn = /** @type {HTMLButtonElement} */ ($('#cth-form button'));
    btn.disabled = true;
    try {
      await store.chatReply(threadId, text);
      ta.value = '';
      await refreshChats();
      await refreshThread(true);
    } catch (err) {
      toast(/** @type {any} */ (err)?.status === 409 ? 'চ্যাটটি শেষ করা হয়েছে, উত্তর যায়নি।' : `উত্তর পাঠানো যায়নি: ${/** @type {Error} */ (err).message}`, true);
    } finally {
      btn.disabled = false;
      ta.focus();
    }
  });
  $('#cth-text').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      /** @type {HTMLFormElement} */ ($('#cth-form')).requestSubmit();
    }
  });
  $('#cth-back').addEventListener('click', () => closeThread(true));
  addEventListener('popstate', () => {
    const want = history.state?.nbChat;
    if (want && want !== threadId && location.hash === '#chats') openThread(want, false);
    else if (!want) closeThread(false);
  });
  // Ask for new questions every 5 seconds while this tab is on screen; in the demo, at once when the website tab writes.
  setInterval(() => document.visibilityState === 'visible' && refreshChats(), 5000);
  addEventListener('storage', (e) => e.key === 'nb-demo-v1' && refreshChats());
}

function renderDash() {
  const unread = state.messages.filter((m) => !m.read).length;
  const newEnq = state.enquiries.filter((m) => !m.read).length;
  const newCmp = state.complaints.filter((m) => !m.read).length;
  const open = state.complaints.filter((m) => m.status === 'received' || m.status === 'review').length;
  const waitChat = state.chats.filter(waiting).length;
  const newChat = state.chats.filter((c) => c.unread).length;
  const k = [
    ['ask', 'উত্তর বাকি প্রশ্ন', waitChat],
    ['shield', 'নতুন অভিযোগ', newCmp],
    ['clock', 'খোলা অভিযোগ', open],
    ['briefcase', 'নতুন কাজের প্রস্তাব', newEnq],
    ['mail', 'অপঠিত বার্তা', unread],
    ['bell', 'মোট বিজ্ঞপ্তি', state.notices.length],
    ['building', 'প্রকল্প', state.projects.length],
    ['play', 'ভিডিও', state.videos.length],
    ['users', 'ক্লায়েন্ট', state.clients.length],
  ];
  $('#kpis').innerHTML = k.map(([i, l, v]) => `<li>${icon(String(i))}<b>${bnNum(v)}</b><span>${l}</span></li>`).join('');
  /** @type {Record<string, number>} */
  const badges = { messages: unread, enquiries: newEnq, complaints: newCmp, chats: newChat };
  document.title = `${newChat ? `(${bnNum(newChat)}) ` : ''}অ্যাডমিন প্যানেল | ন্যায্য বাজার`;
  for (const [col, n] of Object.entries(badges)) $(`[data-count="${col}"]`).textContent = n ? bnNum(n) : '';
}

function renderAll() {
  renderNotices();
  renderProjects();
  renderVideos();
  renderClients();
  renderInbox();
  renderChats();
  renderDash();
}

async function load() {
  try {
    const lists = await Promise.all(COLS.map((c) => store.list(c)));
    COLS.forEach((c, i) => (state[c] = lists[i]));
    renderAll();
  } catch (e) {
    toast(`তথ্য লোড করা যায়নি: ${/** @type {Error} */ (e).message}`, true);
  }
}

/* ---------- Editor (notices, projects, videos, clients) ---------- */
/** @typedef {{k: string, label: string, type?: string, req?: boolean, max?: number, options?: string[][] | (() => string[][]), hint?: string}} EdField */
/** @type {Record<string, EdField[]>} */
const schema = {
  notices: [
    { k: 'date', label: 'তারিখ', type: 'date', req: true },
    { k: 'category', label: 'বিভাগ', type: 'select', options: Object.entries(noticeCategories).map(([id, l]) => [id, l.bn]) },
    { k: 'title.bn', label: 'শিরোনাম (বাংলা)', req: true, max: 160 },
    { k: 'title.en', label: 'শিরোনাম (English)', max: 160 },
    { k: 'body.bn', label: 'বিস্তারিত (বাংলা)', type: 'textarea', max: 1000 },
    { k: 'body.en', label: 'বিস্তারিত (English)', type: 'textarea', max: 1000 },
    { k: 'ticker', label: 'ওয়েবসাইটের চলমান টিকারে দেখাবে', type: 'checkbox' },
    { k: 'highlight', label: 'হোম পেজের হাইলাইটসে দেখাবে', type: 'checkbox' },
  ],
  projects: [
    { k: 'title.bn', label: 'প্রকল্পের নাম (বাংলা)', req: true, max: 160 },
    { k: 'title.en', label: 'প্রকল্পের নাম (English)', max: 160 },
    { k: 'category', label: 'বিভাগ', type: 'select', options: services.map((s) => [s.id, s.title.bn]) },
    { k: 'status', label: 'অবস্থা', type: 'select', options: Object.entries(projectStatus).map(([id, l]) => [id, l.bn]) },
    { k: 'year', label: 'সাল', type: 'number' },
    { k: 'client.bn', label: 'ক্লায়েন্ট (বাংলা)', max: 120 },
    { k: 'client.en', label: 'ক্লায়েন্ট (English)', max: 120 },
    { k: 'location.bn', label: 'স্থান (বাংলা)', max: 80 },
    { k: 'location.en', label: 'স্থান (English)', max: 80 },
    { k: 'value.bn', label: 'চুক্তিমূল্য (বাংলা, যেমন ৳ ১.২ কোটি)', max: 40 },
    { k: 'value.en', label: 'চুক্তিমূল্য (English, e.g. Tk 1.2 crore)', max: 40 },
    { k: 'tender.bn', label: 'দরপত্র বা কার্যাদেশ নম্বর (বাংলা)', max: 120 },
    { k: 'tender.en', label: 'দরপত্র বা কার্যাদেশ নম্বর (English)', max: 120 },
    { k: 'start', label: 'কাজ শুরুর তারিখ', type: 'date' },
    { k: 'end', label: 'শেষ হওয়ার কথা', type: 'date' },
    { k: 'plan.bn', label: 'কাজের পরিকল্পনা (বাংলা)', type: 'textarea', max: 1500, hint: 'কী বানানো হবে, কত বড়, মূল অংশগুলো কী কী' },
    { k: 'plan.en', label: 'কাজের পরিকল্পনা (English)', type: 'textarea', max: 1500 },
  ],
  videos: [
    { k: 'title.bn', label: 'শিরোনাম (বাংলা)', req: true, max: 160 },
    { k: 'title.en', label: 'শিরোনাম (English)', max: 160 },
    {
      k: 'project',
      label: 'কোন প্রকল্পের ভিডিও',
      type: 'select',
      options: () => [['', 'কোনো প্রকল্প নয়'], ...state.projects.map((p) => [p.id, p.title?.bn ?? ''])],
    },
    { k: 'date', label: 'ভিডিও করার তারিখ', type: 'date', req: true },
    { k: 'src', label: 'YouTube লিংক', max: 200, hint: 'যেমন https://www.youtube.com/watch?v=... বা https://youtu.be/...' },
    ...(mode === 'live' ? [{ k: 'file', label: 'অথবা ভিডিও ফাইল (MP4 বা WebM, সর্বোচ্চ ৯৫ এমবি)', type: 'file' }] : []),
    { k: 'published', label: 'ওয়েবসাইটে দেখাবে', type: 'checkbox' },
  ],
  clients: [
    { k: 'name.bn', label: 'নাম (বাংলা)', req: true, max: 160 },
    { k: 'name.en', label: 'নাম (English)', max: 160 },
    { k: 'type', label: 'ধরন', type: 'select', options: orgTypes.map(([k, v]) => [k, v.bn]) },
    { k: 'since', label: 'কোন সাল থেকে', type: 'number' },
    { k: 'person', label: 'যোগাযোগকারী', max: 80 },
    { k: 'phone', label: 'মোবাইল', type: 'tel', max: 16 },
    { k: 'email', label: 'ইমেইল', type: 'email', max: 120 },
    { k: 'address', label: 'ঠিকানা', type: 'textarea', max: 300 },
    { k: 'note', label: 'নিজস্ব নোট (গোপন)', type: 'textarea', max: 1000 },
    { k: 'public', label: 'ওয়েবসাইটের ক্লায়েন্ট পেজে নাম দেখাবে', type: 'checkbox' },
  ],
};
const colName = { notices: 'বিজ্ঞপ্তি', projects: 'প্রকল্প', videos: 'ভিডিও', clients: 'ক্লায়েন্ট' };
const fresh = {
  notices: () => ({ date: today(), category: 'general', ticker: true, highlight: false, title: {}, body: {} }),
  projects: () => ({
    category: 'building',
    status: 'ongoing',
    year: new Date().getFullYear(),
    title: {},
    client: {},
    location: {},
    value: {},
    tender: {},
    plan: {},
    start: today(),
    end: '',
    progress: 0,
    milestones: [],
    updates: [],
    budget: {},
  }),
  videos: () => ({ date: today(), project: '', kind: 'youtube', src: '', published: true, title: {} }),
  clients: () => ({ name: {}, type: 'govt', since: new Date().getFullYear(), public: false }),
};

const getPath = (/** @type {any} */ o, /** @type {string} */ k) => k.split('.').reduce((a, x) => (a == null ? a : a[x]), o);
function setPath(/** @type {any} */ o, /** @type {string} */ k, /** @type {any} */ v) {
  const ks = k.split('.');
  let cur = o;
  for (const x of ks.slice(0, -1)) cur = cur[x] ??= {};
  cur[/** @type {string} */ (ks.at(-1))] = v;
}

/** @typedef {'notices'|'projects'|'videos'|'clients'} EdCol */
/** @type {{col: EdCol, item: any}|null} */
let editing = null;

function openEditor(/** @type {EdCol} */ col, /** @type {any} */ item = null) {
  const base = item ? structuredClone(item) : fresh[col]();
  // A YouTube video is edited as its full link, which is what people copy.
  if (col === 'videos' && base.kind === 'youtube' && base.src) base.src = `https://www.youtube.com/watch?v=${base.src}`;
  editing = { col, item: base };
  $('#ed-title').textContent = `${item ? 'সম্পাদনা:' : 'নতুন'} ${colName[col]}`;
  $('#ed-fields').innerHTML = schema[col]
    .map((f, i) => {
      const id = `ed-${i}`;
      const v = f.type === 'file' ? '' : (getPath(base, f.k) ?? '');
      const req = f.req ? ' required' : '';
      const max = f.max ? ` maxlength="${f.max}"` : '';
      const hint = f.hint ? `<small class="fhint">${esc(f.hint)}</small>` : '';
      if (f.type === 'checkbox')
        return `<label class="chk" for="${id}"><input id="${id}" type="checkbox" data-k="${f.k}" ${v ? 'checked' : ''}><span>${f.label}</span></label>`;
      let input;
      const opts = typeof f.options === 'function' ? f.options() : (f.options ?? []);
      if (f.type === 'select')
        input = `<select id="${id}" data-k="${f.k}">${opts.map(([o, l]) => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
      else if (f.type === 'textarea') input = `<textarea id="${id}" data-k="${f.k}" rows="3"${max}${req}>${esc(v)}</textarea>`;
      else if (f.type === 'file') input = `<input id="${id}" data-k="${f.k}" type="file" accept="video/mp4,video/webm">`;
      else
        input = `<input id="${id}" data-k="${f.k}" type="${f.type ?? 'text'}" value="${esc(v)}"${max}${req}${f.type === 'number' ? ' min="1990" max="2100"' : ''}>`;
      return `<div class="field${f.type === 'textarea' ? ' wide' : ''}"><label for="${id}">${f.label}${f.req ? ' *' : ''}</label>${hint}${input}<p class="ferr" id="${id}-e" hidden></p></div>`;
    })
    .join('');
  openModal(/** @type {HTMLDialogElement} */ ($('#editor')));
  /** @type {HTMLElement} */ ($('#ed-fields [data-k]')).focus();
}

const fieldError = (/** @type {HTMLElement} */ el, /** @type {string} */ msg) => {
  const errEl = $(`#${el.id}-e`);
  if (errEl) {
    errEl.textContent = msg;
    errEl.hidden = !msg;
  }
  el.setAttribute('aria-invalid', String(!!msg));
  return !msg;
};

$('#edform').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!editing) return;
  const { col, item } = editing;
  let ok = true;
  /** @type {File|null} */
  let file = null;
  for (const el of /** @type {HTMLInputElement[]} */ ($$('[data-k]', $('#ed-fields')))) {
    const k = /** @type {string} */ (el.dataset.k);
    if (el.type === 'file') {
      file = el.files?.[0] ?? null;
      continue;
    }
    const v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(toAscii(el.value)) || undefined : el.value.trim();
    let msg = el.required && !v ? 'এই ঘরটি পূরণ করুন।' : '';
    if (!msg && el.type === 'tel' && v && !PHONE_RE.test(normPhone(v))) msg = '১১ সংখ্যার মোবাইল নম্বর লিখুন।';
    if (!msg && el.type === 'email' && v && !EMAIL_RE.test(String(v))) msg = 'সঠিক ইমেইল লিখুন।';
    if (!fieldError(el, msg)) ok = false;
    setPath(item, k, el.type === 'tel' && v ? normPhone(v) : v);
  }
  if (col === 'videos') {
    const srcEl = /** @type {HTMLInputElement} */ ($('#ed-fields [data-k="src"]'));
    const fileEl = /** @type {HTMLInputElement|null} */ ($('#ed-fields [data-k="file"]'));
    if (file) {
      const big = file.size > 95 * 1024 * 1024;
      const kind = /^video\/(mp4|webm)$/.test(file.type);
      if (fileEl && !fieldError(fileEl, big ? 'ফাইলটি ৯৫ এমবির বেশি।' : kind ? '' : 'শুধু MP4 বা WebM ফাইল।')) ok = false;
    } else if (item.kind === 'file' && !item.src.startsWith('http')) {
      // Editing an uploaded video without a new file keeps the old one.
    } else {
      const id = youtubeId(item.src);
      if (!fieldError(srcEl, id ? '' : 'সঠিক YouTube লিংক দিন।')) ok = false;
      item.kind = 'youtube';
      item.src = id ?? '';
    }
  }
  if (!ok) return;
  try {
    if (col === 'videos' && file) {
      toast('ভিডিও আপলোড হচ্ছে, অপেক্ষা করুন...');
      const r = await store.upload(file);
      item.kind = 'file';
      item.src = r.key;
    }
    await store.save(col, item);
    /** @type {HTMLDialogElement} */ ($('#editor')).close();
    toast(item.id ? 'পরিবর্তন সংরক্ষিত হয়েছে।' : 'নতুন তথ্য যোগ হয়েছে।');
    editing = null;
    await load();
  } catch (err) {
    toast(`সংরক্ষণ করা যায়নি: ${/** @type {Error} */ (err).message}`, true);
  }
});

for (const b of $$('[data-close]')) b.addEventListener('click', () => /** @type {HTMLDialogElement} */ (b.closest('dialog')).close());

/** Custom confirm: browser confirm() is blocked in some frames and is hard to read. */
function confirmDelete(/** @type {string} */ text, title = 'মুছে ফেলবেন?', yes = 'হ্যাঁ, মুছুন') {
  const d = /** @type {HTMLDialogElement} */ ($('#confirm'));
  $('#cf-title').textContent = title;
  $('#cf-yes').textContent = yes;
  $('#cf-text').textContent = text;
  d.returnValue = '';
  openModal(d);
  return new Promise((res) => d.addEventListener('close', () => res(d.returnValue === 'yes'), { once: true }));
}

/* ---------- Complaint details and updates ---------- */
/** @type {any} */
let current = null;
const trackUrl = (/** @type {any} */ k) => `${site.domain}/${k.lang === 'en' ? 'en/' : ''}complaint.html?code=${k.code}#track`;

function fillComplaint(/** @type {any} */ k) {
  current = k;
  $('#cd-title').textContent = `অভিযোগ ${k.code}`;
  const row = (/** @type {string} */ l, /** @type {string} */ v, wide = false) =>
    v ? `<div${wide ? ' class="wide"' : ''}><dt>${l}</dt><dd>${esc(v)}</dd></div>` : '';
  const hist = (k.history ?? [])
    .map(
      (/** @type {any} */ h) =>
        `<li><time>${esc(fmtDate(h.date, 'bn'))}</time><b>${esc(cStatus(h.status))}</b>${h.note ? `<p>${esc(h.note)}</p>` : ''}${h.notified ? `<small>অভিযোগকারীকে জানানো হয়েছে ${esc(fmtDate(h.notified, 'bn'))}</small>` : '<small class="warn">এখনো জানানো হয়নি</small>'}</li>`,
    )
    .join('');
  $('#cd-info').innerHTML = k.unreadable
    ? '<p class="none">এই অভিযোগের গোপন অংশ পড়া যাচ্ছে না। PII_KEY ঠিক আছে কি না দেখুন।</p>'
    : `<h3>অভিযোগ</h3>
<dl class="kv">${row('ধরন', optLabel(complaintTypes, k.type))}${row('যার বিরুদ্ধে', k.accused)}${row('পদ বা কাজ', k.role)}${row('ঘটনার তারিখ', k.when ? fmtDate(k.when, 'bn') : '')}${row('স্থান', k.site, true)}${row('বিবরণ', k.details, true)}</dl>
<h3>${icon('shield')}অভিযোগকারী <span class="lock">গোপন</span></h3>
<dl class="kv">${row('নাম', k.name)}${row('মোবাইল', bnNum(k.phone))}${row('আপডেট পাবেন', optLabel(updateChannels, k.channel))}${row('ইমেইল', k.email)}${row('ঠিকানা', k.address, true)}</dl>
<h3>অগ্রগতি</h3><ol class="timeline">${hist}</ol>`;
  /** @type {HTMLSelectElement} */ ($('#cd-status')).innerHTML = Object.entries(complaintStatus)
    .map(([v, l]) => `<option value="${v}" ${v === k.status ? 'selected' : ''}>${esc(l.bn)}</option>`)
    .join('');
  /** @type {HTMLTextAreaElement} */ ($('#cd-note')).value = '';
  /** @type {HTMLTextAreaElement} */ ($('#cd-staff')).value = k.staffNote ?? '';
  // Offer to tell the complainant about the latest update until it has been sent.
  const last = k.history?.at(-1);
  const box = $('#cd-notify');
  box.hidden = !last;
  if (last) {
    const text = updateMessage({ code: k.code, status: last.status, note: last.note, lang: k.lang }, trackUrl(k));
    /** @type {HTMLTextAreaElement} */ ($('#cd-msg')).value = text;
    /** @type {HTMLAnchorElement} */ ($('#cd-wa')).href = `https://wa.me/88${k.phone}?text=${encodeURIComponent(text)}`;
    /** @type {HTMLAnchorElement} */ ($('#cd-sms')).href = `sms:+88${k.phone}?body=${encodeURIComponent(text)}`;
    $('#cd-wa').classList.toggle('ghost', k.channel !== 'whatsapp');
    $('#cd-sms').classList.toggle('ghost', k.channel !== 'sms');
    const sent = $('#cd-sent');
    sent.hidden = !last.notified;
    sent.textContent = last.notified ? `সর্বশেষ আপডেটটি ${fmtDate(last.notified, 'bn')} তারিখে জানানো হয়েছে।` : '';
  }
}

async function openComplaint(/** @type {string} */ id) {
  const k = state.complaints.find((x) => x.id === id);
  if (!k) return;
  fillComplaint(k);
  openModal(/** @type {HTMLDialogElement} */ ($('#cdlg')));
  if (!k.read) {
    // Opening it marks it as seen, without adding a line to its history.
    await store.updateComplaint(k.id, { status: k.status, note: '', staffNote: k.staffNote ?? '' });
    await reloadComplaint(k.id);
  }
}

async function reloadComplaint(/** @type {string} */ id) {
  await load();
  const k = state.complaints.find((x) => x.id === id);
  if (k && /** @type {HTMLDialogElement} */ ($('#cdlg')).open) fillComplaint(k);
}

/* ---------- Project progress, stages and private budget ---------- */
/** @type {any} */
let prog = null;
const byNewest = (/** @type {any[]} */ list) => [...(list ?? [])].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
const num0 = (/** @type {string} */ id) => Math.max(0, Number(toAscii(/** @type {HTMLInputElement} */ ($(id)).value)) || 0);

function budgetSummary() {
  if (!prog) return;
  const contract = num0('#bd-contract');
  const spent = num0('#bd-spent');
  const received = num0('#bd-received');
  const progress = pct(prog.progress);
  const lines = [];
  if (contract) {
    const spentPct = pct((spent / contract) * 100);
    const earned = Math.round((contract * progress) / 100);
    lines.push(`<div><dt>খরচ হয়েছে</dt><dd>${taka(spent, 'bn')} (চুক্তিমূল্যের ${bnNum(spentPct)}%)</dd></div>`);
    lines.push(`<div><dt>কাজ অনুযায়ী বিল হওয়ার কথা</dt><dd>${taka(earned, 'bn')}</dd></div>`);
    lines.push(`<div><dt>বিল পাওনা বাকি</dt><dd>${taka(Math.max(0, earned - received), 'bn')}</dd></div>`);
    lines.push(`<div><dt>চুক্তির বাকি অংশ</dt><dd>${taka(Math.max(0, contract - received), 'bn')}</dd></div>`);
    if (spentPct > progress + 10) lines.push(`<p class="warn">কাজ ${bnNum(progress)}% হয়েছে, কিন্তু খরচ ${bnNum(spentPct)}%। খরচ কাজের চেয়ে এগিয়ে আছে।</p>`);
  }
  const share = timeShare(prog.start, prog.end, today());
  if (share !== null && prog.status === 'ongoing' && share > progress + 10)
    lines.push(`<p class="warn">নির্ধারিত সময়ের ${bnNum(share)}% পেরিয়েছে, কাজ হয়েছে ${bnNum(progress)}%। কাজ সময়ের চেয়ে পিছিয়ে আছে।</p>`);
  $('#bd-sum').innerHTML = lines.length
    ? `<dl class="kv">${lines.filter((l) => l.startsWith('<div')).join('')}</dl>${lines.filter((l) => l.startsWith('<p')).join('')}`
    : '<p class="muted">চুক্তিমূল্য দিলে হিসাব দেখাবে।</p>';
}

function renderMilestones() {
  $('#pd-ms').innerHTML = prog.milestones.length
    ? prog.milestones
        .map(
          (/** @type {any} */ m, /** @type {number} */ i) => `<li class="ms-${esc(m.state)}"><span>${esc(m.title?.bn)}</span>
  <select data-ms="${i}" aria-label="${esc(m.title?.bn)} এর অবস্থা">${Object.entries(milestoneStates)
    .map(([k, v]) => `<option value="${k}" ${k === m.state ? 'selected' : ''}>${v.bn}</option>`)
    .join('')}</select>
  <button type="button" class="ib del" data-msdel="${i}" aria-label="ধাপ মুছুন">${icon('close')}</button></li>`,
        )
        .join('')
    : '<li class="none">এখনো কোনো ধাপ নেই। নিচে ধাপের নাম লিখে যোগ করুন।</li>';
}

function fillProgress(/** @type {any} */ p) {
  prog = { ...structuredClone(p), milestones: structuredClone(p.milestones ?? []), budget: { ...(p.budget ?? {}) } };
  $('#pd-title').textContent = `অগ্রগতি: ${p.title?.bn ?? ''}`;
  $('#pd-now').innerHTML =
    `<div class="pg"><progress max="100" value="${pct(p.progress)}" aria-label="বর্তমান অগ্রগতি">${pct(p.progress)}%</progress><b>${bnNum(pct(p.progress))}%</b></div><p class="muted">${p.start ? `শুরু ${esc(fmtDate(p.start, 'bn'))}` : 'শুরুর তারিখ দেওয়া নেই'}${p.end ? `, শেষ হওয়ার কথা ${esc(fmtDate(p.end, 'bn'))}` : ''}</p>`;
  /** @type {HTMLInputElement} */ ($('#pu-date')).value = today();
  for (const id of ['#pu-pct', '#pu-range']) /** @type {HTMLInputElement} */ ($(id)).value = String(pct(p.progress));
  /** @type {HTMLTextAreaElement} */ ($('#pu-bn')).value = '';
  /** @type {HTMLTextAreaElement} */ ($('#pu-en')).value = '';
  $('#pd-log').innerHTML = byNewest(p.updates).length
    ? byNewest(p.updates)
        .map(
          (/** @type {any} */ u) =>
            `<li><time>${esc(fmtDate(u.date, 'bn'))}</time><b>${bnNum(pct(u.progress))}%</b><p>${esc(u.note?.bn)}</p><button type="button" class="ib del" data-delup="${esc(u.id)}" aria-label="এই আপডেট মুছুন">${icon('close')}</button></li>`,
        )
        .join('')
    : '<li class="none">এখনো কোনো আপডেট নেই।</li>';
  renderMilestones();
  for (const k of ['contract', 'spent', 'received']) /** @type {HTMLInputElement} */ ($(`#bd-${k}`)).value = prog.budget[k] ? String(prog.budget[k]) : '';
  budgetSummary();
}

function openProgress(/** @type {string} */ id) {
  const p = state.projects.find((x) => x.id === id);
  if (!p) return;
  fillProgress(p);
  openModal(/** @type {HTMLDialogElement} */ ($('#pdlg')));
}

async function reloadProgress() {
  const id = prog?.id;
  await load();
  const p = state.projects.find((x) => x.id === id);
  if (p && /** @type {HTMLDialogElement} */ ($('#pdlg')).open) fillProgress(p);
}

function wireProgress() {
  const range = /** @type {HTMLInputElement} */ ($('#pu-range'));
  const box = /** @type {HTMLInputElement} */ ($('#pu-pct'));
  range.addEventListener('input', () => (box.value = range.value));
  box.addEventListener('input', () => (range.value = String(pct(toAscii(box.value)))));
  $('#pdform').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!prog) return;
    const note = /** @type {HTMLTextAreaElement} */ ($('#pu-bn'));
    if (!fieldError(note, note.value.trim().length >= 3 ? '' : 'কী কাজ হয়েছে, লিখুন।')) return note.focus();
    const u = {
      date: /** @type {HTMLInputElement} */ ($('#pu-date')).value || today(),
      progress: pct(toAscii(box.value)),
      note: { bn: note.value.trim(), en: /** @type {HTMLTextAreaElement} */ ($('#pu-en')).value.trim() },
    };
    try {
      await store.addUpdate(prog.id, u);
      toast('আপডেট যোগ হয়েছে। ওয়েবসাইটে এখনই দেখা যাবে।');
      await reloadProgress();
    } catch (err) {
      toast(`যোগ করা যায়নি: ${/** @type {Error} */ (err).message}`, true);
    }
  });
  $('#pdlg').addEventListener('click', async (e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!b || !prog) return;
    if (b.dataset.delup) {
      await store.removeUpdate(prog.id, b.dataset.delup);
      toast('আপডেটটি মুছে ফেলা হয়েছে।');
      await reloadProgress();
    } else if (b.dataset.msdel !== undefined) {
      prog.milestones.splice(Number(b.dataset.msdel), 1);
      renderMilestones();
    } else if (b.id === 'ms-add') {
      const inp = /** @type {HTMLInputElement} */ ($('#ms-new'));
      const t = inp.value.trim();
      if (!t) return inp.focus();
      prog.milestones.push({ title: { bn: t, en: '' }, state: 'todo' });
      inp.value = '';
      renderMilestones();
    }
  });
  $('#pdlg').addEventListener('change', (e) => {
    const el = /** @type {HTMLSelectElement} */ (e.target);
    if (prog && el.dataset.ms !== undefined) {
      prog.milestones[Number(el.dataset.ms)].state = el.value;
      renderMilestones();
    }
  });
  for (const k of ['contract', 'spent', 'received']) $(`#bd-${k}`).addEventListener('input', budgetSummary);
  $('#pd-save').addEventListener('click', async () => {
    if (!prog) return;
    const budget = { contract: num0('#bd-contract'), spent: num0('#bd-spent'), received: num0('#bd-received') };
    try {
      await store.save('projects', { ...prog, budget });
      toast('ধাপ ও বাজেট সংরক্ষিত হয়েছে।');
      await reloadProgress();
    } catch (err) {
      toast(`সংরক্ষণ করা যায়নি: ${/** @type {Error} */ (err).message}`, true);
    }
  });
}

/* ---------- Events ---------- */
function wire() {
  wireProgress();
  wireChats();
  for (const b of $$('.snav button')) b.addEventListener('click', () => show(/** @type {string} */ (b.dataset.view), true));
  for (const b of $$('[data-new]')) b.addEventListener('click', () => openEditor(/** @type {EdCol} */ (b.dataset.new)));
  document.addEventListener('click', async (e) => {
    const el = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!el) return;
    const id = el.dataset.id ?? '';
    if (el.dataset.edit) {
      const col = /** @type {EdCol} */ (el.dataset.edit);
      openEditor(
        col,
        state[col].find((x) => x.id === id),
      );
    } else if (el.dataset.del) {
      const col = /** @type {import('./store.js').Col} */ (el.dataset.del);
      const it = state[col].find((x) => x.id === id);
      const name = it?.title?.bn ?? it?.name?.bn ?? it?.name ?? it?.org ?? '';
      if (!(await confirmDelete(`"${name}" স্থায়ীভাবে মুছে যাবে। এটি ফেরানো যাবে না।`))) return;
      try {
        await store.remove(col, id);
        if (col === 'chats' && id === threadId) closeThread(true);
        toast('মুছে ফেলা হয়েছে।');
        await load();
      } catch (err) {
        toast(`মুছতে পারা যায়নি: ${/** @type {Error} */ (err).message}`, true);
      }
    } else if (el.dataset.read) {
      const col = /** @type {'messages'|'enquiries'} */ (el.dataset.col ?? 'messages');
      const m = state[col].find((x) => x.id === el.dataset.read);
      if (!m) return;
      await store.save(col, { id: m.id, read: !m.read });
      await load();
    } else if (el.dataset.chat) {
      if (location.hash !== '#chats') show('chats', true);
      await openThread(el.dataset.chat);
    } else if (el.dataset.chatClose) {
      if (!(await confirmDelete('প্রশ্নকারী আর এই চ্যাটে লিখতে পারবেন না। দরকার হলে তিনি নতুন চ্যাট শুরু করবেন।', 'চ্যাট শেষ করবেন?', 'হ্যাঁ, শেষ করুন'))) return;
      try {
        await store.chatClose(el.dataset.chatClose);
        toast('চ্যাট শেষ করা হয়েছে।');
        await refreshChats();
        await refreshThread(true);
      } catch (err) {
        toast(`চ্যাট শেষ করা যায়নি: ${/** @type {Error} */ (err).message}`, true);
      }
    } else if (el.dataset.cmp) {
      await openComplaint(el.dataset.cmp);
    } else if (el.dataset.prog) {
      openProgress(el.dataset.prog);
    } else if (el.dataset.cf) {
      cmpFilter = el.dataset.cf;
      renderInbox();
    }
  });
  document.addEventListener('change', async (e) => {
    const el = /** @type {HTMLInputElement} */ (e.target);
    const key = el.dataset.toggle;
    const col = /** @type {EdCol} */ (el.dataset.col ?? '');
    if (!key || !col) return;
    const n = state[col].find((x) => x.id === el.dataset.id);
    if (!n) return;
    try {
      await store.save(col, { ...n, [key]: el.checked });
      toast(el.checked ? 'চালু করা হয়েছে।' : 'বন্ধ করা হয়েছে।');
      await load();
    } catch (err) {
      el.checked = !el.checked;
      toast(`সংরক্ষণ করা যায়নি: ${/** @type {Error} */ (err).message}`, true);
    }
  });
  $('#cdform').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!current) return;
    const u = {
      status: /** @type {HTMLSelectElement} */ ($('#cd-status')).value,
      note: /** @type {HTMLTextAreaElement} */ ($('#cd-note')).value.trim(),
      staffNote: /** @type {HTMLTextAreaElement} */ ($('#cd-staff')).value.trim(),
    };
    try {
      await store.updateComplaint(current.id, u);
      toast(u.status !== current.status || u.note ? 'হালনাগাদ সংরক্ষিত হয়েছে। এবার অভিযোগকারীকে জানান।' : 'নোট সংরক্ষিত হয়েছে।');
      await reloadComplaint(current.id);
      if (u.status !== current.status || u.note) $('#cd-msg').focus();
    } catch (err) {
      toast(`সংরক্ষণ করা যায়নি: ${/** @type {Error} */ (err).message}`, true);
    }
  });
  for (const id of ['#cd-wa', '#cd-sms'])
    $(id).addEventListener('click', async () => {
      if (!current) return;
      await store.markNotified(current.id);
      await reloadComplaint(current.id);
    });
  $('#cd-del').addEventListener('click', async () => {
    if (!current) return;
    const k = current;
    /** @type {HTMLDialogElement} */ ($('#cdlg')).close();
    if (!(await confirmDelete(`অভিযোগ ${k.code} স্থায়ীভাবে মুছে যাবে। এটি ফেরানো যাবে না।`))) return;
    await store.remove('complaints', k.id);
    toast('অভিযোগ মুছে ফেলা হয়েছে।');
    await load();
  });
  $('#logout').addEventListener('click', () => {
    if (mode === 'live') {
      location.href = '/cdn-cgi/access/logout';
      return;
    }
    try {
      sessionStorage.removeItem(SESSION);
    } catch {
      /* storage unavailable */
    }
    location.replace(location.pathname);
  });
  $('#reset')?.addEventListener('click', async () => {
    if (!(await confirmDelete('আপনার করা সব পরিবর্তন মুছে নমুনা তথ্য ফিরে আসবে।'))) return;
    await store.reset();
    toast('নমুনা তথ্য ফিরে এসেছে।');
    await load();
  });
  addEventListener('hashchange', () => show(location.hash.slice(1)));
}

async function start(/** @type {string} */ who) {
  $('#login').hidden = true;
  $('#app').hidden = false;
  $('#who').textContent = who;
  wire();
  show(location.hash.slice(1));
  await load();
}

/* ---------- Boot ---------- */
wireThemeToggle(/** @type {HTMLButtonElement} */ ($('#mode')));
if (mode === 'live') {
  store
    .me()
    .then((/** @type {any} */ r) => start(r.email))
    .catch(() => {
      document.body.innerHTML =
        '<main class="denied"><h1>প্রবেশাধিকার নেই</h1><p>এই পেজ শুধু অনুমোদিত অ্যাডমিনের জন্য।</p><p><a href="/">ওয়েবসাইটে ফিরে যান</a></p></main>';
    });
} else {
  let has = false;
  try {
    has = sessionStorage.getItem(SESSION) === '1';
  } catch {
    /* storage unavailable */
  }
  if (has) start('ডেমো অ্যাডমিন');
  else demoLogin();
}
