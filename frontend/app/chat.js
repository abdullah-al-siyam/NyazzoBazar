// @ts-check
/**
 * Live Q&A chat box (the "প্রশ্ন করুন" button at the bottom right of every page).
 *  - Common questions get an automatic answer at once (shared/chat.js), clearly marked as automatic.
 *  - Anything else goes to the admin panel; replies appear here while the box is open.
 *  - Name and mobile are asked once, before the first message, so a reply is never lost.
 *  - The chat continues across pages: its id and key are kept in this browser (localStorage).
 *  - Opening the box is a history step, so the Back button closes it.
 */
import { quickAnswers, chatStartFields, cleanChatText, officeOpen, CHAT_POLL_MS, CHAT_TEXT_MAX } from '../../shared/chat.js';
import { validate } from '../../shared/forms.js';
import { turnstileSiteKey } from '../../shared/config.js';
import { pages } from '../../shared/i18n.js';
import { esc } from '../../shared/render.js';
import { icon } from '../../shared/icons.js';
import { setError, loadTurnstile } from './forms-ui.js';

const SAVED = 'nb-chat';

/** @typedef {{id: string, key: string, name: string, seen: number}} Saved */

/** @returns {Saved | null} */
function readSaved() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVED) ?? 'null');
    return s && typeof s.id === 'string' && typeof s.key === 'string' ? s : null;
  } catch {
    return null;
  }
}
function writeSaved(/** @type {Saved | null} */ s) {
  try {
    if (s) localStorage.setItem(SAVED, JSON.stringify(s));
    else localStorage.removeItem(SAVED);
  } catch {
    /* storage unavailable: the chat lasts for this page only */
  }
}

/** "YYYY-MM-DD HH:MM:SS" (UTC, as D1 stores it) to a short Dhaka time. */
function clock(/** @type {string} */ at, /** @type {'bn'|'en'} */ lang) {
  const d = new Date(`${String(at).replace(' ', 'T')}Z`);
  if (Number.isNaN(d.getTime())) return '';
  const t = d.toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-GB', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' });
  return lang === 'bn' ? t.replace('AM', 'পূর্বাহ্ণ').replace('PM', 'অপরাহ্ণ') : t;
}

/**
 * @param {{store: any, lang: 'bn'|'en', mode: 'live'|'demo', root: string}} o
 */
export function createChat({ store, lang, mode, root }) {
  const bn = lang === 'bn';
  const L = (/** @type {string} */ b, /** @type {string} */ e) => (bn ? b : e);
  const fab = /** @type {HTMLButtonElement} */ (document.querySelector('.fab .ask'));
  const badge = /** @type {HTMLElement} */ (fab.querySelector('.ask-n'));
  /** @type {Saved | null} */
  let saved = readSaved();
  let after = 0;
  let pendingText = '';
  let timer = 0;
  /** @type {Set<number>} */
  const shown = new Set();
  /** @type {HTMLElement | null} */
  let box = null;
  let tsWidget = '';

  const pageHref = (/** @type {string} */ id) => {
    const p = pages.find((x) => x.id === id);
    return p ? `${root}${bn ? '' : 'en/'}${p.file}` : '#';
  };

  /* ---------- Building the box ---------- */
  function build() {
    const open = officeOpen();
    const el = document.createElement('section');
    el.className = 'chatbox';
    el.id = 'chatbox';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-labelledby', 'cb-h');
    el.hidden = true;
    el.innerHTML = `<div class="cb-head">
  <div><h2 id="cb-h">${L('লাইভ প্রশ্নোত্তর', 'Live questions')}</h2>
  <p class="cb-st ${open ? 'on' : 'off'}"><span class="dot" aria-hidden="true"></span>${open ? L('এখন অফিস খোলা, সাধারণত কয়েক মিনিটে উত্তর', 'Office open, replies usually within minutes') : L('অফিস এখন বন্ধ, অফিস খুললে উত্তর পাবেন', 'Office closed now, we reply when it opens')}</p></div>
  <button class="x" type="button" data-cb-close aria-label="${L('বন্ধ করুন', 'Close')}">${icon('close')}</button>
</div>
<div class="cb-body" id="cb-body" aria-live="polite">
  <div class="msg bot"><small>${L('স্বয়ংক্রিয় উত্তর', 'Automatic answer')}</small><p>${L('স্বাগতম! প্রশ্ন লিখে পাঠান, আমাদের একজন কর্মকর্তা উত্তর দেবেন। নিচের প্রশ্নগুলোর উত্তর সাথে সাথে পাবেন।', 'Welcome! Type your question and one of our officers will reply. The questions below are answered at once.')}</p></div>
</div>
<div class="cb-quick" id="cb-quick">${quickAnswers.map((q, i) => `<button type="button" data-q="${i}">${esc(q.q[lang])}</button>`).join('')}</div>
<form class="cb-start" id="cb-start" novalidate hidden>
  <p>${L('উত্তর যেন হারিয়ে না যায়, তাই নাম আর মোবাইল নম্বর দিন। দরকার হলে আমরা ফোনেও জানাব।', 'So the reply is not lost, please give your name and mobile. We may call back if needed.')}</p>
  ${chatStartFields
    .map(
      (f) =>
        `<div class="field"><label for="cs-${f.k}">${esc(f.label[lang])}</label><input id="cs-${f.k}" name="${f.k}" type="${f.type === 'tel' ? 'tel' : 'text'}" autocomplete="${f.auto ?? ''}" ${f.type === 'tel' ? 'inputmode="tel" maxlength="16"' : 'maxlength="80"'} required aria-describedby="cs-${f.k}-e"><p class="ferr" id="cs-${f.k}-e" hidden></p></div>`,
    )
    .join('')}
  <p class="cb-note">${icon('shield')}<span>${L('গোপন অভিযোগের জন্য', 'For a private complaint use the')} <a href="${pageHref('complaint')}">${L('অভিযোগ বাক্স', 'complaint box')}</a> ${L('ব্যবহার করুন।', '.')}</span></p>
  <input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
  ${mode === 'live' ? '<div class="cb-ts"></div>' : ''}
  <div class="cb-row"><button class="btn sm ghost" type="button" data-cb-cancel>${L('বাতিল', 'Cancel')}</button><button class="btn sm" type="submit">${L('চ্যাট শুরু করুন', 'Start chat')}</button></div>
  <p class="fstatus" role="status"></p>
</form>
<p class="cb-closed" id="cb-closed" hidden>${L('এই চ্যাট শেষ হয়েছে।', 'This chat has ended.')} <button class="btn sm ghost" type="button" data-cb-new>${L('নতুন চ্যাট শুরু করুন', 'Start a new chat')}</button></p>
<form class="cb-send" id="cb-send" novalidate>
  <label class="vh" for="cb-text">${L('আপনার প্রশ্ন', 'Your question')}</label>
  <textarea id="cb-text" rows="2" maxlength="${CHAT_TEXT_MAX}" placeholder="${L('আপনার প্রশ্ন লিখুন', 'Type your question')}"></textarea>
  <button class="cb-go" type="submit" aria-label="${L('পাঠান', 'Send')}">${icon('send')}</button>
</form>`;
    document.body.append(el);
    el.addEventListener('click', onClick);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });
    /** @type {HTMLFormElement} */ (el.querySelector('#cb-send')).addEventListener('submit', onSend);
    /** @type {HTMLTextAreaElement} */ (el.querySelector('#cb-text')).addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        /** @type {HTMLFormElement} */ (el.querySelector('#cb-send')).requestSubmit();
      }
    });
    /** @type {HTMLFormElement} */ (el.querySelector('#cb-start')).addEventListener('submit', onStart);
    return el;
  }

  const $ = (/** @type {string} */ s) => /** @type {HTMLElement} */ (/** @type {HTMLElement} */ (box).querySelector(s));

  function bubble(/** @type {'me'|'staff'|'bot'} */ who, /** @type {string} */ html, /** @type {string} */ meta = '') {
    const body = $('#cb-body');
    const d = document.createElement('div');
    d.className = `msg ${who}`;
    d.innerHTML = `${meta ? `<small>${meta}</small>` : ''}${html}`;
    body.append(d);
    body.scrollTop = body.scrollHeight;
    return d;
  }

  function showMessages(/** @type {any[]} */ list) {
    for (const m of list) {
      if (shown.has(m.seq)) continue;
      shown.add(m.seq);
      after = Math.max(after, m.seq);
      const text = `<p>${esc(m.text)}</p>`;
      if (m.sender === 'admin') bubble('staff', text, `${L('ন্যায্য বাজার', 'Nyajjo Bazar')}, ${clock(m.at, lang)}`);
      else bubble('me', text, clock(m.at, lang));
    }
  }

  /* ---------- Talking to the server ---------- */
  async function poll() {
    if (!saved) return;
    try {
      const r = await store.chatPoll(saved.id, saved.key, after);
      if (box && !box.hidden) {
        showMessages(r.messages);
        const lastAdmin = Math.max(saved.seen ?? 0, ...r.messages.filter((/** @type {any} */ m) => m.sender === 'admin').map((/** @type {any} */ m) => m.seq));
        saved = { ...saved, seen: lastAdmin };
        writeSaved(saved);
        setUnread(0);
      } else {
        setUnread(r.messages.filter((/** @type {any} */ m) => m.sender === 'admin' && m.seq > (saved?.seen ?? 0)).length);
      }
      if (box) $('#cb-closed').hidden = r.status !== 'closed';
      if (box) $('#cb-send').hidden = r.status === 'closed';
    } catch (e) {
      if (/** @type {any} */ (e)?.status === 404) reset();
    }
  }

  function setUnread(/** @type {number} */ n) {
    badge.hidden = !n;
    badge.textContent = n ? (bn ? String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]) : String(n)) : '';
  }

  /** Poll quickly while the box is open and the tab is visible; slowly otherwise, only for the badge. */
  function schedule() {
    clearTimeout(timer);
    if (!saved) return;
    const fast = box && !box.hidden && document.visibilityState === 'visible';
    timer = window.setTimeout(
      async () => {
        await poll();
        schedule();
      },
      fast ? CHAT_POLL_MS : 30_000,
    );
  }

  function reset() {
    saved = null;
    writeSaved(null);
    after = 0;
    shown.clear();
    if (box) {
      for (const m of box.querySelectorAll('.msg.me, .msg.staff')) m.remove();
      $('#cb-quick').hidden = false;
      $('#cb-closed').hidden = true;
      $('#cb-send').hidden = false;
    }
  }

  async function onSend(/** @type {SubmitEvent} */ e) {
    e.preventDefault();
    const ta = /** @type {HTMLTextAreaElement} */ ($('#cb-text'));
    const text = cleanChatText(ta.value);
    if (!text) return ta.focus();
    if (!saved) {
      pendingText = text;
      $('#cb-start').hidden = false;
      $('#cb-send').hidden = true;
      $('#cb-quick').hidden = true;
      if (mode === 'live') renderTurnstile();
      /** @type {HTMLElement} */ ($('#cs-name')).focus();
      return;
    }
    ta.value = '';
    const temp = bubble('me', `<p>${esc(text)}</p>`, L('পাঠানো হচ্ছে', 'Sending'));
    try {
      await store.chatSend(saved.id, saved.key, text);
      temp.remove();
      await poll();
    } catch (err) {
      temp.classList.add('fail');
      /** @type {HTMLElement} */ (temp.querySelector('small')).textContent =
        /** @type {any} */ (err)?.status === 409 ? L('চ্যাট শেষ হয়েছে', 'Chat has ended') : L('পাঠানো যায়নি, আবার চেষ্টা করুন', 'Not sent, try again');
      ta.value = text;
    }
  }

  async function onStart(/** @type {SubmitEvent} */ e) {
    e.preventDefault();
    const form = /** @type {HTMLFormElement} */ (e.currentTarget);
    const data = new FormData(form);
    const input = { name: String(data.get('name') ?? ''), phone: String(data.get('phone') ?? '') };
    const r = validate(chatStartFields, input);
    for (const f of chatStartFields) setError(form, `cs-${f.k}`, !r.ok && r.bad.includes(f.k) ? f.err[lang] : '');
    if (!r.ok) return;
    const status = /** @type {HTMLElement} */ (form.querySelector('.fstatus'));
    const btn = /** @type {HTMLButtonElement} */ (form.querySelector('button[type="submit"]'));
    btn.disabled = true;
    try {
      const out = await store.chatStart({
        ...r.v,
        text: pendingText,
        page: location.pathname.split('/').pop() || 'index.html',
        lang,
        website: String(data.get('website') ?? ''),
        token: String(data.get('cf-turnstile-response') ?? ''),
      });
      saved = { id: out.id, key: out.key, name: r.v.name, seen: 0 };
      writeSaved(saved);
      pendingText = '';
      form.hidden = true;
      $('#cb-send').hidden = false;
      /** @type {HTMLTextAreaElement} */ ($('#cb-text')).value = '';
      bubble(
        'bot',
        `<p>${L(`ধন্যবাদ ${esc(r.v.name)}। আপনার প্রশ্ন পৌঁছেছে, একজন কর্মকর্তা এখানেই উত্তর দেবেন।`, `Thank you ${esc(r.v.name)}. Your question has arrived; an officer will reply here.`)}</p>`,
        L('স্বয়ংক্রিয় উত্তর', 'Automatic answer'),
      );
      await poll();
      schedule();
      /** @type {HTMLElement} */ ($('#cb-text')).focus();
    } catch (err) {
      status.textContent =
        /** @type {any} */ (err)?.status === 429
          ? L('অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন, বা ফোন করুন।', 'Too many tries. Please try later or call us.')
          : L('চ্যাট শুরু করা যায়নি। আবার চেষ্টা করুন, বা ফোন করুন।', 'Could not start the chat. Try again or call us.');
      status.className = 'fstatus bad';
    } finally {
      btn.disabled = false;
      // @ts-ignore Turnstile adds a global when it loads
      if (window.turnstile && tsWidget) window.turnstile.reset(tsWidget);
    }
  }

  /** Turnstile check before a chat starts (live site only). */
  function renderTurnstile() {
    if (tsWidget) return;
    loadTurnstile();
    const tryRender = (/** @type {number} */ n) => {
      // @ts-ignore Turnstile adds a global when it loads
      const ts = window.turnstile;
      if (ts) tsWidget = ts.render($('.cb-ts'), { sitekey: turnstileSiteKey, language: lang });
      else if (n > 0) setTimeout(() => tryRender(n - 1), 300);
    };
    tryRender(30);
  }

  function onClick(/** @type {MouseEvent} */ e) {
    const b = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!b) return;
    if (b.dataset.cbClose !== undefined) close();
    else if (b.dataset.q !== undefined) {
      const q = quickAnswers[Number(b.dataset.q)];
      bubble('me', `<p>${esc(q.q[lang])}</p>`);
      bubble(
        'bot',
        `<p>${esc(q.a[lang])}</p><a href="${pageHref(q.page)}">${L('বিস্তারিত দেখুন', 'See details')}${icon('chevron')}</a>`,
        L('স্বয়ংক্রিয় উত্তর', 'Automatic answer'),
      );
    } else if (b.dataset.cbCancel !== undefined) {
      $('#cb-start').hidden = true;
      $('#cb-send').hidden = false;
      $('#cb-quick').hidden = !!saved;
    } else if (b.dataset.cbNew !== undefined) {
      reset();
      /** @type {HTMLElement} */ ($('#cb-text')).focus();
    }
  }

  /* ---------- Open and close (Back closes it too) ---------- */
  function open() {
    box ??= build();
    box.hidden = false;
    fab.setAttribute('aria-expanded', 'true');
    history.pushState({ nbChat: true }, '');
    if (saved) {
      $('#cb-quick').hidden = true;
      poll();
    }
    schedule();
    /** @type {HTMLElement} */ ($('#cb-text')).focus();
  }
  function hide() {
    if (!box || box.hidden) return;
    box.hidden = true;
    fab.setAttribute('aria-expanded', 'false');
    fab.focus();
    schedule();
  }
  function close() {
    if (history.state?.nbChat) history.back();
    else hide();
  }
  addEventListener('popstate', () => !history.state?.nbChat && hide());
  addEventListener('visibilitychange', schedule);
  // Demo: an admin reply saved in another tab of this browser shows here at once.
  addEventListener('storage', (e) => e.key === 'nb-demo-v1' && saved && poll());

  fab.addEventListener('click', () => (box && !box.hidden ? close() : open()));
  if (saved) {
    poll();
    schedule();
  }
  return { open };
}
