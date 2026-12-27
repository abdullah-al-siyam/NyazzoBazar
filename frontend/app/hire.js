// @ts-check
/** Work offer page: the shared enquiry form, then a thank-you note in its place. */
import { enquiryFields } from '../../shared/forms.js';
import { wireForm, sendError, loadTurnstile } from './forms-ui.js';

/** @param {{store: any, lang: 'bn'|'en', mode: 'live'|'demo'}} o */
export function initHire({ store, lang, mode }) {
  const form = /** @type {HTMLFormElement|null} */ (document.querySelector('#eform'));
  const done = /** @type {HTMLElement|null} */ (document.querySelector('#edone'));
  if (!form || !done) return;
  if (mode === 'live') loadTurnstile();
  const bn = lang === 'bn';
  wireForm({
    form,
    fields: enquiryFields,
    prefix: 'e',
    lang,
    text: {
      invalid: bn ? 'লাল চিহ্নিত ঘরগুলো ঠিক করে আবার পাঠান।' : 'Fix the fields marked in red and send again.',
      sending: bn ? 'পাঠানো হচ্ছে' : 'Sending',
      failed: (e) => sendError(e, lang),
    },
    send: async (v) => {
      await store.sendEnquiry(v);
      form.hidden = true;
      done.hidden = false;
      done.focus();
    },
  });
  done.querySelector('[data-again]')?.addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    /** @type {HTMLElement|null} */ (form.querySelector('input'))?.focus();
  });
}
