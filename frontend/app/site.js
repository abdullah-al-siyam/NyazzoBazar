// @ts-check
/**
 * Public site behaviour: mobile menu, notice ticker, filters, live content and the contact form.
 * The page is complete without this script; it only adds interaction and fresh data.
 */
import { createStore } from './store.js';
import { ui } from '../../shared/i18n.js';
import { tickerItem, projectCard, noticeItem, highlightCard, videoCard, clientItem, liveCard, projectDetail, tx, byDate } from '../../shared/render.js';
import { dhakaToday } from '../../shared/forms.js';
import { icon } from '../../shared/icons.js';
import { wireThemeToggle } from './theme-toggle.js';
import { holidays2027, nextHoliday, weekday } from '../../shared/holidays.js';
import { fmtDate, dayNames } from '../../shared/i18n.js';

const meta = (/** @type {string} */ n) => document.querySelector(`meta[name="${n}"]`)?.getAttribute('content') ?? '';
const mode = /** @type {'live'|'demo'} */ (meta('nb-mode') === 'live' ? 'live' : 'demo');
const root = meta('nb-root');
const lang = /** @type {'bn'|'en'} */ (document.documentElement.lang === 'en' ? 'en' : 'bn');
const page = document.body.dataset.page ?? '';
const ctx = { lang, root, page, mode };
const t = ui[lang];
const store = createStore(mode, root);
const $ = (/** @type {string} */ s, /** @type {ParentNode} */ el = document) => el.querySelector(s);
const $$ = (/** @type {string} */ s, /** @type {ParentNode} */ el = document) => [...el.querySelectorAll(s)];

/* Demo: the admin panel opens from the demo link with #admin added at the end. */
function adminShortcut() {
  if (mode === 'demo' && location.hash === '#admin') location.href = `${root}admin/index.html`;
}
adminShortcut();
addEventListener('hashchange', adminShortcut);

/*
 * Choices on a page (filters) are kept in the address, e.g. projects.html?cat=roads. Each change adds a
 * history step, so the Back button goes to the previous choice instead of leaving the page, and a
 * copied link opens with the same choice.
 */
const param = (/** @type {string} */ k) => new URLSearchParams(location.search).get(k);
function pushParam(/** @type {string} */ k, /** @type {string} */ v) {
  const u = new URL(location.href);
  if (v === 'all') u.searchParams.delete(k);
  else u.searchParams.set(k, v);
  if (u.href !== location.href) history.pushState({ nb: k }, '', u);
}
/** Callbacks that re-read the address after Back or Forward. */
const onAddress = /** @type {Array<() => void>} */ ([]);
/** The content last drawn on the page, to skip redrawing when nothing changed. */
let lastData = '';
addEventListener('popstate', () => onAddress.forEach((f) => f()));

/* ---------- Day / night ---------- */
wireThemeToggle(/** @type {HTMLButtonElement|null} */ ($('.mode')));

/* ---------- Moving pictures rest while off screen (saves battery, keeps scrolling smooth) ---------- */
const motion =
  'IntersectionObserver' in window
    ? new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle('off', !e.isIntersecting)), { rootMargin: '120px' })
    : null;
/**
 * Start watching every scene and live icon under `scope` (called again after cards are re-drawn).
 * @param {ParentNode} [scope]
 */
function watchMotion(scope = document) {
  if (!motion) return;
  for (const el of scope.querySelectorAll('.hero-art, .art, .live')) motion.observe(el);
}
watchMotion();

/* ---------- Back to top ---------- */
{
  const up = /** @type {HTMLButtonElement|null} */ ($('.fab .up'));
  if (up) {
    const onScroll = () => (up.hidden = scrollY < 700);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    up.addEventListener('click', () => {
      scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      /** @type {HTMLElement|null} */ ($('#main'))?.focus({ preventScroll: true });
    });
  }
}

/* ---------- Holidays: next holiday line, calendar filters, today ---------- */
{
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const next = nextHoliday(today);
  if (next) {
    const same = holidays2027.filter((h) => h.date === next.date).map((h) => h.name[lang]);
    const text = `${same.join(', ')}, ${fmtDate(next.date, lang)}, ${dayNames[lang][weekday(next.date)]}`;
    for (const el of /** @type {HTMLElement[]} */ ($$('[data-next-holiday]'))) {
      el.textContent = el.tagName === 'P' ? `${lang === 'bn' ? 'পরবর্তী সরকারি ছুটি' : 'Next government holiday'}: ${text}` : text;
      el.hidden = false;
    }
    for (const el of /** @type {HTMLElement[]} */ ($$('[data-next-holiday-item]'))) el.hidden = false;
  }
  document.querySelector(`.month td[data-date="${today}"]`)?.classList.add('today');
  const months = /** @type {HTMLElement|null} */ ($('.months'));
  const box = $('[data-hfilter]');
  if (months && box) {
    const choose = (/** @type {string} */ type) => {
      const b = /** @type {HTMLElement|null} */ (box.querySelector(`button[data-type="${type}"]`)) ?? /** @type {HTMLElement} */ (box.querySelector('button'));
      type = b.dataset.type ?? 'all';
      for (const x of $$('button', box)) x.setAttribute('aria-pressed', String(x === b));
      months.dataset.show = type;
      for (const li of /** @type {HTMLElement[]} */ ($$('.hi'))) li.hidden = type !== 'all' && li.dataset.type !== type;
      for (const g of /** @type {HTMLElement[]} */ ($$('.hm'))) g.hidden = !g.querySelector('.hi:not([hidden])');
    };
    box.addEventListener('click', (e) => {
      const b = /** @type {HTMLElement} */ (e.target).closest('button');
      if (!b) return;
      choose(b.dataset.type ?? 'all');
      pushParam('type', b.dataset.type ?? 'all');
    });
    const fromAddress = () => choose(param('type') ?? 'all');
    onAddress.push(fromAddress);
    if (param('type')) fromAddress();
    // Picking a holiday in the list points it out on the calendar.
    for (const li of /** @type {HTMLElement[]} */ ($$('.hi'))) {
      li.tabIndex = 0;
      const show = () => {
        for (const x of $$('.hi.on, .month td.pulse')) x.classList.remove('on', 'pulse');
        li.classList.add('on');
        const cell = document.querySelector(`.month td[data-date="${li.dataset.date}"]`);
        if (cell) {
          cell.classList.add('pulse');
          if (matchMedia('(min-width: 1001px)').matches) cell.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      };
      li.addEventListener('click', show);
      li.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), show()));
    }
  }
}

/* ---------- Mobile menu ---------- */
{
  const btn = /** @type {HTMLButtonElement|null} */ ($('.burger'));
  const drawer = /** @type {HTMLElement|null} */ ($('#drawer'));
  if (btn && drawer) {
    const set = (/** @type {boolean} */ open) => {
      drawer.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? t.close : t.menu);
      btn.innerHTML = icon(open ? 'close' : 'menu');
    };
    // An open menu is a history step: Back closes it, as on a phone app, instead of leaving the page.
    const open = () => {
      set(true);
      history.pushState({ nbDrawer: true }, '');
    };
    const close = () => {
      if (history.state?.nbDrawer) history.back();
      else set(false);
    };
    addEventListener('popstate', () => !drawer.hidden && !history.state?.nbDrawer && set(false));
    btn.addEventListener('click', () => (drawer.hidden ? open() : close()));
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drawer.hidden) {
        close();
        btn.focus();
      }
    });
    matchMedia('(min-width: 1141px)').addEventListener('change', (e) => e.matches && !drawer.hidden && close());
  }
  const more = /** @type {HTMLDetailsElement|null} */ ($('.more'));
  if (more) {
    document.addEventListener('click', (e) => {
      if (more.open && !more.contains(/** @type {Node} */ (e.target))) more.open = false;
    });
    more.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        more.open = false;
        /** @type {HTMLElement} */ (more.querySelector('summary')).focus();
      }
    });
  }
}

/* ---------- Ticker (hover or keyboard focus holds it; reduced-motion users get a still, scrollable row) ---------- */
const tickerBox = /** @type {HTMLElement|null} */ ($('.ticker'));
const track = /** @type {HTMLElement|null} */ ($('[data-ticker]'));

/** Repeat the list once so the scroll loops without a gap; the copy is hidden from assistive tech. */
function loopTicker() {
  if (!track) return;
  const html = track.innerHTML;
  track.innerHTML = html + html.replace(/<li>/g, '<li aria-hidden="true">').replace(/<a /g, '<a tabindex="-1" ');
  requestAnimationFrame(() => track.style.setProperty('--dur', `${Math.max(20, Math.round(track.scrollWidth / 2 / 70))}s`));
  if (tickerBox) tickerBox.hidden = track.children.length === 0;
}

function fillTicker(/** @type {any[]} */ items) {
  if (!track) return;
  track.innerHTML = items.map((n) => tickerItem(ctx, n)).join('');
  loopTicker();
}

/* ---------- Filters ---------- */
function setupFilter(
  /** @type {string} */ group,
  /** @type {string} */ listSel,
  /** @type {string} */ itemSel,
  /** @type {HTMLInputElement|null} */ search = null,
) {
  const box = $(`[data-filter="${group}"]`);
  const list = $(listSel);
  if (!box || !list) return () => {};
  const valid = (/** @type {string|null} */ v) => (v && box.querySelector(`button[data-cat="${v}"]`) ? v : 'all');
  let cat = valid(param('cat'));
  const mark = () => {
    for (const x of /** @type {HTMLElement[]} */ ($$('button', box))) x.setAttribute('aria-pressed', String(x.dataset.cat === cat));
  };
  const apply = () => {
    const q = (search?.value ?? '').trim().toLowerCase();
    let shown = 0;
    for (const el of /** @type {HTMLElement[]} */ ($$(itemSel, list))) {
      const ok = (cat === 'all' || el.dataset.cat === cat) && (!q || (el.textContent ?? '').toLowerCase().includes(q));
      el.hidden = !ok;
      if (ok) shown++;
    }
    const empty = /** @type {HTMLElement|null} */ (list.parentElement?.querySelector('[data-empty]') ?? null);
    if (empty) empty.hidden = shown > 0;
  };
  box.addEventListener('click', (e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!b) return;
    cat = valid(b.dataset.cat ?? 'all');
    mark();
    apply();
    pushParam('cat', cat);
  });
  onAddress.push(() => {
    cat = valid(param('cat'));
    mark();
    apply();
  });
  if (cat !== 'all') {
    mark();
    apply();
  }
  search?.addEventListener('input', apply);
  return apply;
}
const applyProjects = setupFilter('projects', '[data-projects]', '.pcard');
const applyNotices = setupFilter('notices', '[data-notices]', '.notice', /** @type {HTMLInputElement|null} */ ($('#nsearch')));

/* ---------- Fresh content (admin edits) ---------- */
/** @param {{notices: any[], projects: any[], videos?: any[], clients?: any[]}} [given] content already fetched */
async function refresh(given) {
  /** @type {{notices: any[], projects: any[], videos?: any[], clients?: any[]}} */
  let data;
  try {
    data = given ?? (await store.content());
  } catch {
    return; // keep the content built into the page
  }
  lastData = JSON.stringify(data);
  const notices = [...data.notices].sort(byDate);
  fillTicker(notices.filter((n) => n.ticker));
  const hl = $('[data-highlights]');
  if (hl)
    hl.innerHTML = notices
      .filter((n) => n.highlight)
      .slice(0, 3)
      .map((n) => highlightCard(ctx, n))
      .join('');
  const pl = /** @type {HTMLElement|null} */ ($('[data-projects]'));
  if (pl) {
    const lim = Number(pl.dataset.limit) || data.projects.length;
    pl.innerHTML = data.projects
      .slice(0, lim)
      .map((p) => projectCard(ctx, p, (data.videos ?? []).filter((v) => v.project === p.id).length))
      .join('');
    watchMotion(pl);
    applyProjects();
  }
  const live = /** @type {HTMLElement|null} */ ($('[data-live]'));
  if (live) {
    live.innerHTML = data.projects
      .filter((p) => p.status === 'ongoing')
      .map((p) => liveCard(ctx, p))
      .join('');
    /** @type {HTMLElement} */ (live.closest('section')).hidden = !live.children.length;
  }
  const pd = /** @type {HTMLElement|null} */ ($('[data-project-page]'));
  if (pd) showProject(pd, data);
  const vl = /** @type {HTMLElement|null} */ ($('[data-videos]'));
  if (vl && data.videos) {
    vl.innerHTML = data.videos.map((v) => videoCard(ctx, v, data.projects)).join('');
    watchMotion(vl);
    /** @type {HTMLElement} */ (vl.nextElementSibling).hidden = data.videos.length > 0;
    pointToProjectVideo();
  }
  const cl = /** @type {HTMLElement|null} */ ($('[data-clients]'));
  if (cl && data.clients) {
    cl.innerHTML = data.clients.map((x) => clientItem(ctx, x)).join('');
    /** @type {HTMLElement} */ (cl.nextElementSibling).hidden = data.clients.length > 0;
  }
  const nl = $('[data-notices]');
  if (nl) {
    nl.innerHTML = notices.map((n) => noticeItem(ctx, n)).join('');
    applyNotices();
    if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }
}
/* ---------- One project page (project.html?id=...) ---------- */
function showProject(/** @type {HTMLElement} */ box, /** @type {{projects: any[], videos?: any[]}} */ data) {
  const p = data.projects.find((x) => x.id === param('id'));
  if (!p) {
    box.innerHTML = `<div class="nf-proj"><h1>${lang === 'bn' ? 'প্রকল্পটি পাওয়া যায়নি' : 'Project not found'}</h1><p><a class="btn" href="${root}${lang === 'en' ? 'en/' : ''}projects.html">${lang === 'bn' ? 'সব প্রকল্প দেখুন' : 'See all projects'}</a></p></div>`;
    return;
  }
  const videos = (data.videos ?? []).filter((v) => v.project === p.id).length;
  box.innerHTML = projectDetail(ctx, p, videos, dhakaToday());
  document.title = `${tx(p.title, lang)} | ${lang === 'bn' ? 'ন্যায্য বাজার লিমিটেড' : 'Nyajjo Bazar Limited'}`;
}

/*
 * Live data (lastData is declared near the top so the first refresh can set it): pages with progress or lists check for changes every minute while visible. In the demo,
 * a change saved in the admin panel in another tab of this browser shows here at once.
 */
async function refreshIfChanged() {
  const data = await store.content().catch(() => null);
  if (data && JSON.stringify(data) !== lastData) await refresh(data);
}
addEventListener('storage', (e) => e.key === 'nb-demo-v1' && refreshIfChanged());
setInterval(() => document.visibilityState === 'visible' && refreshIfChanged(), 60_000);

/* ---------- Work videos: play in place on the live site ---------- */
/** "Watch the work" links from project cards land on videos.html#p-<project>: point at those videos. */
function pointToProjectVideo() {
  if (!location.hash.startsWith('#p-')) return;
  const cards = /** @type {HTMLElement[]} */ ($$(`.vcard[data-project="${CSS.escape(location.hash.slice(1))}"]`));
  for (const c of $$('.vcard.pick')) c.classList.remove('pick');
  for (const c of cards) c.classList.add('pick');
  cards[0]?.scrollIntoView({ block: 'center' });
}
pointToProjectVideo();
document.addEventListener('click', (e) => {
  const a = /** @type {HTMLAnchorElement|null} */ (/** @type {HTMLElement} */ (e.target).closest('.vbtn'));
  // The demo link cannot show outside players, so there the link simply opens YouTube.
  if (!a || mode !== 'live') return;
  const box = /** @type {HTMLElement} */ (a.parentElement);
  const src = a.dataset.src ?? '';
  if (a.dataset.kind === 'youtube' && /^[\w-]{11}$/.test(src)) {
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${src}?autoplay=1&rel=0`;
    f.title = a.textContent ?? '';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    box.replaceChildren(f);
  } else if (a.dataset.kind === 'file') {
    e.preventDefault();
    const v = document.createElement('video');
    v.src = a.href;
    v.controls = true;
    v.autoplay = true;
    v.playsInline = true;
    v.preload = 'metadata';
    box.replaceChildren(v);
  }
});

loopTicker();
refresh();

/* ---------- Pages with their own forms ---------- */
/* Live Q&A chat: loaded on the first click, or at once if this browser already has a chat going. */
const askBtn = document.querySelector('.fab .ask');
if (askBtn) {
  /** @type {Promise<{open: () => void}> | null} */
  let chat = null;
  const loadChat = () => (chat ??= import('./chat.js').then((m) => m.createChat({ store, lang, mode, root })));
  let going = false;
  try {
    going = !!localStorage.getItem('nb-chat');
  } catch {
    /* storage unavailable */
  }
  if (going) loadChat();
  else askBtn.addEventListener('click', () => loadChat().then((c) => c.open()), { once: true });
}

if (page === 'complaint') import('./complaint.js').then((m) => m.initComplaint({ store, lang, mode }));
if (page === 'hire') import('./hire.js').then((m) => m.initHire({ store, lang, mode }));

/* ---------- Contact form ---------- */
{
  const form = /** @type {HTMLFormElement|null} */ ($('#cform'));
  if (form) {
    const f = t.form;
    const status = /** @type {HTMLElement} */ ($('.fstatus', form));
    const submit = /** @type {HTMLButtonElement} */ ($('button[type="submit"]', form));
    if (mode === 'live') {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      s.async = true;
      s.defer = true;
      document.head.append(s);
    }
    const fieldErr = (/** @type {string} */ id, /** @type {string} */ msg) => {
      const input = /** @type {HTMLElement} */ ($(`#${id}`));
      const p = /** @type {HTMLElement} */ ($(`#${id}-e`));
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) input.setAttribute('aria-describedby', `${id}-e`);
      else input.removeAttribute('aria-describedby');
      p.textContent = msg;
      p.hidden = !msg;
      return !msg;
    };
    const val = (/** @type {string} */ id) => /** @type {HTMLInputElement} */ ($(`#${id}`)).value.trim();
    /** Accept Bangla or English digits; normalise to an 11-digit 01XXXXXXXXX number. */
    const phone = () =>
      val('f-phone')
        .replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
        .replace(/[\s-]/g, '')
        .replace(/^\+?88/, '');
    const check = () => {
      const ok = [
        fieldErr('f-name', val('f-name').length >= 2 ? '' : f.needName),
        fieldErr('f-phone', /^01\d{9}$/.test(phone()) ? '' : f.needPhone),
        fieldErr('f-email', !val('f-email') || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('f-email')) ? '' : f.needEmail),
        fieldErr('f-msg', val('f-msg').length >= 10 ? '' : f.needMsg),
      ];
      return ok.every(Boolean);
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.className = 'fstatus';
      if (!check()) {
        status.textContent = f.invalid;
        status.classList.add('bad');
        /** @type {HTMLElement|null} */ ($('[aria-invalid="true"]', form))?.focus();
        return;
      }
      const data = new FormData(form);
      const msg = {
        name: val('f-name'),
        org: val('f-org'),
        phone: phone(),
        email: val('f-email'),
        topic: val('f-topic'),
        message: val('f-msg'),
        website: String(data.get('website') ?? ''),
        token: String(data.get('cf-turnstile-response') ?? ''),
        lang,
      };
      submit.disabled = true;
      submit.textContent = f.sending;
      try {
        await store.sendMessage(msg);
        status.textContent = mode === 'live' ? f.ok : f.okDemo;
        status.classList.add('ok');
        form.reset();
        // @ts-ignore Turnstile adds a global when it loads
        if (mode === 'live' && window.turnstile) window.turnstile.reset();
      } catch {
        status.textContent = f.err;
        status.classList.add('bad');
      } finally {
        submit.disabled = false;
        submit.textContent = f.send;
      }
    });
  }
}
