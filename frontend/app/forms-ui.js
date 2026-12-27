// @ts-check
/**
 * Browser side of the shared forms (shared/forms.js): read the fields, show each problem next to
 * its field, and send. The server runs the same validate() again, so these checks are for speed and
 * clarity, not for safety.
 */
import { validate } from '../../shared/forms.js';

/** @typedef {import('../../shared/forms.js').Field} Field */

/** Load Cloudflare Turnstile once (live site only; the demo has no server to check it). */
export function loadTurnstile() {
  if (document.querySelector('script[data-turnstile]')) return;
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
  s.async = true;
  s.defer = true;
  s.dataset.turnstile = '1';
  document.head.append(s);
}

/** Show or clear the message under one field. */
export function setError(/** @type {HTMLElement} */ form, /** @type {string} */ id, /** @type {string} */ msg) {
  const box = /** @type {HTMLElement|null} */ (form.querySelector(`#${id}`));
  const p = /** @type {HTMLElement|null} */ (form.querySelector(`#${id}-e`));
  if (box) box.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (p) {
    p.textContent = msg;
    p.hidden = !msg;
  }
}

/** Values of the shared fields, keyed like the definition. */
function read(/** @type {HTMLFormElement} */ form, /** @type {Field[]} */ fields) {
  const data = new FormData(form);
  /** @type {Record<string, unknown>} */
  const out = {};
  for (const f of fields) out[f.k] = f.type === 'check' ? data.get(f.k) === 'on' : String(data.get(f.k) ?? '');
  out.website = String(data.get('website') ?? '');
  out.token = String(data.get('cf-turnstile-response') ?? '');
  return out;
}

/**
 * @param {object} o
 * @param {HTMLFormElement} o.form
 * @param {Field[]} o.fields
 * @param {string} o.prefix        id prefix used by renderFields()
 * @param {'bn'|'en'} o.lang
 * @param {(v: Record<string, any>) => Promise<void>} o.send   resolves when the server accepted it
 * @param {{invalid: string, sending: string, failed: (e: any) => string}} o.text
 */
export function wireForm({ form, fields, prefix, lang, send, text }) {
  const status = /** @type {HTMLElement} */ (form.querySelector('.fstatus'));
  const submit = /** @type {HTMLButtonElement} */ (form.querySelector('button[type="submit"]'));
  const label = submit.innerHTML;
  const check = () => {
    const input = read(form, fields);
    const r = validate(fields, input);
    const bad = r.ok ? [] : r.bad;
    for (const f of fields) setError(form, `${prefix}-${f.k}`, bad.includes(f.k) ? f.err[lang] : '');
    return { r, input };
  };
  // After the first try, fix messages as the person types instead of waiting for the next submit.
  let tried = false;
  form.addEventListener('input', () => tried && check());
  form.addEventListener('change', () => tried && check());

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    tried = true;
    status.className = 'fstatus';
    status.textContent = '';
    const { r, input } = check();
    if (!r.ok) {
      status.textContent = text.invalid;
      status.classList.add('bad');
      /** @type {HTMLElement|null} */ (form.querySelector('[aria-invalid="true"] input, [aria-invalid="true"]:not(fieldset)'))?.focus();
      return;
    }
    submit.disabled = true;
    submit.textContent = text.sending;
    try {
      await send({ ...r.v, website: input.website, token: input.token, lang });
      tried = false;
      form.reset();
    } catch (err) {
      status.textContent = text.failed(err);
      status.classList.add('bad');
    } finally {
      submit.disabled = false;
      submit.innerHTML = label;
      // @ts-ignore Turnstile adds a global when it loads
      if (window.turnstile) window.turnstile.reset();
    }
  });
}

/** Message for a failed send, by HTTP status. */
export function sendError(/** @type {any} */ err, /** @type {'bn'|'en'} */ lang) {
  const s = err?.status;
  if (s === 429) return lang === 'bn' ? 'অল্প সময়ে অনেকবার পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' : 'Too many tries in a short time. Please try again later.';
  if (s === 400 && /verification/.test(err?.message ?? ''))
    return lang === 'bn' ? 'যাচাই সম্পন্ন হয়নি। পেজটি আবার লোড করে চেষ্টা করুন।' : 'The check did not complete. Reload the page and try again.';
  return lang === 'bn'
    ? 'পাঠানো যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন, অথবা সরাসরি ফোন করুন।'
    : 'Could not send. Check your connection and try again, or call us.';
}
