// @ts-check
/**
 * Complaint box page: two panes, "make a complaint" (#new) and "check a complaint" (#track).
 * The panes follow the address hash, so the browser's Back button returns to the previous pane
 * instead of leaving the page.
 */
import { complaintFields, complaintStatus, CODE_RE, normCode, toAscii } from '../../shared/forms.js';
import { fmtDate } from '../../shared/i18n.js';
import { esc } from '../../shared/render.js';
import { wireForm, sendError, setError, loadTurnstile } from './forms-ui.js';

/** @param {{store: any, lang: 'bn'|'en', mode: 'live'|'demo'}} o */
export function initComplaint({ store, lang, mode }) {
  const bn = lang === 'bn';
  const $ = (/** @type {string} */ s) => /** @type {HTMLElement} */ (document.querySelector(s));
  const panes = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('[data-pane]')]);
  const tabs = /** @type {HTMLAnchorElement[]} */ ([...document.querySelectorAll('[data-tab]')]);
  if (mode === 'live') loadTurnstile();

  const showPane = (/** @type {boolean} */ focus) => {
    const want = location.hash === '#track' ? 'track' : 'new';
    for (const p of panes) p.hidden = p.dataset.pane !== want;
    for (const t of tabs) {
      if (t.dataset.tab === want) t.setAttribute('aria-current', 'page');
      else t.removeAttribute('aria-current');
    }
    if (focus) /** @type {HTMLElement|null} */ (document.querySelector(`#pane-${want} input, #pane-${want} select`))?.focus({ preventScroll: true });
  };
  addEventListener('hashchange', () => showPane(true));
  showPane(false);

  /* ----- Make a complaint ----- */
  const form = /** @type {HTMLFormElement} */ ($('#kform'));
  const done = $('#kdone');
  let lastCode = '';
  wireForm({
    form,
    fields: complaintFields,
    prefix: 'k',
    lang,
    text: {
      invalid: bn ? 'লাল চিহ্নিত ঘরগুলো ঠিক করে আবার পাঠান।' : 'Fix the fields marked in red and send again.',
      sending: bn ? 'পাঠানো হচ্ছে' : 'Sending',
      failed: (e) => sendError(e, lang),
    },
    send: async (v) => {
      const r = await store.sendComplaint(v);
      lastCode = r.code;
      /** @type {HTMLElement} */ (done.querySelector('[data-code]')).textContent = r.code;
      form.hidden = true;
      done.hidden = false;
      done.focus();
    },
  });
  done.querySelector('[data-copy]')?.addEventListener('click', async (e) => {
    const b = /** @type {HTMLButtonElement} */ (e.currentTarget);
    try {
      await navigator.clipboard.writeText(lastCode);
      b.textContent = bn ? 'কপি হয়েছে' : 'Copied';
    } catch {
      b.textContent = bn ? 'নম্বরটি লিখে নিন' : 'Please write it down';
    }
  });
  done.querySelector('[data-track-new]')?.addEventListener('click', () => {
    /** @type {HTMLInputElement} */ ($('#t-code')).value = lastCode;
  });
  done.querySelector('[data-again]')?.addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    /** @type {HTMLElement} */ (form.querySelector('input'))?.focus();
  });

  /* ----- Check a complaint ----- */
  const tform = /** @type {HTMLFormElement} */ ($('#tform'));
  const out = $('#tresult');
  const code = /** @type {HTMLInputElement} */ ($('#t-code'));
  const last4 = /** @type {HTMLInputElement} */ ($('#t-last4'));
  const tstatus = /** @type {HTMLElement} */ (tform.querySelector('.fstatus'));
  // Links in WhatsApp or SMS updates carry the number: complaint.html?code=NB-XXXXXXXX#track
  const fromLink = new URLSearchParams(location.search).get('code');
  if (fromLink) code.value = normCode(fromLink);
  // "Report a problem" on a project page passes the project name.
  const site = new URLSearchParams(location.search).get('site');
  if (site) /** @type {HTMLInputElement} */ ($('#k-site')).value = site.slice(0, 120);

  const label = (/** @type {string} */ s) => esc((complaintStatus[s] ?? complaintStatus.received)[lang]);
  const render = (/** @type {any} */ r) => {
    const steps = (r.history ?? [])
      .map(
        (/** @type {any} */ h) =>
          `<li class="st-${esc(h.status)}"><time datetime="${esc(h.date)}">${esc(fmtDate(h.date, lang))}</time><b>${label(h.status)}</b>${h.note ? `<p>${esc(h.note)}</p>` : ''}</li>`,
      )
      .join('');
    out.innerHTML = `<div class="tcard">
  <p class="tcode">${bn ? 'অভিযোগ নম্বর' : 'Complaint number'} <b>${esc(r.code)}</b></p>
  <p class="tnow cs-${esc(r.status)}">${label(r.status)}</p>
  <p class="tdate">${bn ? 'জমা দেওয়া হয়েছে' : 'Received on'} ${esc(fmtDate(r.date, lang))}</p>
  <h3>${bn ? 'অগ্রগতি' : 'Progress'}</h3>
  <ol class="timeline">${steps}</ol>
</div>`;
    out.hidden = false;
    out.focus();
  };

  tform.addEventListener('submit', async (e) => {
    e.preventDefault();
    tstatus.className = 'fstatus';
    tstatus.textContent = '';
    const c = normCode(code.value);
    const d = toAscii(last4.value).replace(/\D/g, '');
    const okCode = CODE_RE.test(c);
    const okLast = d.length === 4;
    setError(tform, 't-code', okCode ? '' : bn ? 'নম্বরটি NB- দিয়ে শুরু, মোট ৮টি অক্ষর ও সংখ্যা' : 'The number starts with NB- and has 8 letters and digits');
    setError(tform, 't-last4', okLast ? '' : bn ? 'শেষ ৪টি সংখ্যা লিখুন' : 'Enter the last 4 digits');
    if (!okCode || !okLast) return;
    code.value = c;
    out.hidden = true;
    try {
      render(await store.complaintStatus(c, d));
    } catch (err) {
      const s = /** @type {any} */ (err)?.status;
      tstatus.textContent =
        s === 404
          ? bn
            ? 'এই নম্বর ও মোবাইল নম্বরের মিল পাওয়া যায়নি। দুটোই আবার দেখে নিন।'
            : 'No complaint matches this number and mobile. Please check both.'
          : sendError(err, lang);
      tstatus.classList.add('bad');
    }
  });
}
