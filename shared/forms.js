// @ts-check
/**
 * Public forms that send data in: the complaint box and the work offer.
 * One definition serves three places, so the rules can never drift apart:
 *   templates (render the fields), browser (check before sending), API (check again and clean).
 */
import { services } from './content.js';

/** @typedef {{bn: string, en: string}} T */
/**
 * @typedef {object} Field
 * @property {string} k                 key in the submitted object
 * @property {'text'|'tel'|'email'|'textarea'|'select'|'radio'|'date'|'check'} type
 * @property {T} label
 * @property {T} [hint]                 shown under the label
 * @property {boolean} [req]
 * @property {number} [min]             minimum characters for text
 * @property {number} [max]             maximum characters for text
 * @property {Array<[string, T]>} [options]
 * @property {string} [auto]            autocomplete token
 * @property {number} [rows]
 * @property {boolean} [wide]           spans the full form width
 * @property {T} err                    message when the value is not accepted
 */

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
/** Bangla digits to ASCII, so "০১৭..." and "017..." are the same number. */
export const toAscii = (/** @type {unknown} */ s) => String(s ?? '').replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
/** 11-digit Bangladeshi mobile number without +88, or the cleaned input if it is not one. */
export const normPhone = (/** @type {unknown} */ s) =>
  toAscii(s)
    .replace(/[\s()-]/g, '')
    .replace(/^\+?88/, '');
export const PHONE_RE = /^01[3-9]\d{8}$/;
export const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const phoneErr = { bn: '১১ সংখ্যার মোবাইল নম্বর লিখুন, যেমন ০১৭১২৩৪৫৬৭৮', en: 'Enter an 11-digit mobile number, like 01712345678' };
const emailErr = { bn: 'সঠিক ইমেইল ঠিকানা লিখুন', en: 'Enter a valid e-mail address' };

/* ---------------- Complaint box ---------------- */

export const complaintTypes = /** @type {Array<[string, T]>} */ ([
  ['conduct', { bn: 'খারাপ আচরণ', en: 'Misconduct' }],
  ['bribe', { bn: 'ঘুষ, চাঁদা বা অনিয়ম', en: 'Bribery or irregularity' }],
  ['quality', { bn: 'কাজের মান খারাপ', en: 'Poor quality of work' }],
  ['payment', { bn: 'মজুরি বা পাওনা না দেওয়া', en: 'Unpaid wages or dues' }],
  ['safety', { bn: 'সাইটে নিরাপত্তার ঝুঁকি', en: 'Unsafe site' }],
  ['harass', { bn: 'হয়রানি বা হুমকি', en: 'Harassment or threats' }],
  ['other', { bn: 'অন্য কিছু', en: 'Something else' }],
]);

export const complaintStatus = /** @type {Record<string, T>} */ ({
  received: { bn: 'অভিযোগ গ্রহণ করা হয়েছে', en: 'Complaint received' },
  review: { bn: 'তদন্ত চলছে', en: 'Under investigation' },
  action: { bn: 'ব্যবস্থা নেওয়া হয়েছে', en: 'Action taken' },
  closed: { bn: 'নিষ্পত্তি হয়েছে', en: 'Resolved' },
  unproven: { bn: 'তদন্তে প্রমাণ পাওয়া যায়নি', en: 'Not proven after investigation' },
});

export const updateChannels = /** @type {Array<[string, T]>} */ ([
  ['whatsapp', { bn: 'হোয়াটসঅ্যাপ', en: 'WhatsApp' }],
  ['sms', { bn: 'এসএমএস', en: 'SMS' }],
]);

/** @type {Field[]} */
export const complaintFields = [
  {
    k: 'accused',
    type: 'text',
    req: true,
    min: 2,
    max: 80,
    label: { bn: 'যার বিরুদ্ধে অভিযোগ, তার নাম', en: 'Name of the person you are complaining about' },
    err: { bn: 'যার বিরুদ্ধে অভিযোগ, তার নাম লিখুন', en: 'Enter the name of the person' },
  },
  {
    k: 'role',
    type: 'text',
    max: 120,
    label: { bn: 'তার পদ বা কাজ', en: 'Their position or job' },
    hint: { bn: 'জানা থাকলে লিখুন, যেমন সাইট সুপারভাইজার', en: 'If you know it, e.g. site supervisor' },
    err: { bn: '১২০ অক্ষরের মধ্যে লিখুন', en: 'Keep it under 120 characters' },
  },
  {
    k: 'type',
    type: 'select',
    req: true,
    options: complaintTypes,
    label: { bn: 'অভিযোগের ধরন', en: 'Type of complaint' },
    err: { bn: 'অভিযোগের ধরন বেছে নিন', en: 'Choose a type' },
  },
  {
    k: 'when',
    type: 'date',
    label: { bn: 'ঘটনার তারিখ', en: 'Date of the incident' },
    hint: { bn: 'আনুমানিক হলেও চলবে', en: 'An estimate is fine' },
    err: { bn: 'আজকের বা আগের কোনো তারিখ দিন', en: 'Use today or an earlier date' },
  },
  {
    k: 'site',
    type: 'text',
    max: 120,
    wide: true,
    label: { bn: 'প্রকল্প বা ঘটনার স্থান', en: 'Project or place of the incident' },
    err: { bn: '১২০ অক্ষরের মধ্যে লিখুন', en: 'Keep it under 120 characters' },
  },
  {
    k: 'details',
    type: 'textarea',
    req: true,
    min: 30,
    max: 3000,
    rows: 7,
    wide: true,
    label: { bn: 'কী ঘটেছে, বিস্তারিত লিখুন', en: 'What happened, in detail' },
    hint: { bn: 'কখন, কোথায়, কে কী করেছে, কেউ দেখেছে কি না', en: 'When, where, who did what, and whether anyone saw it' },
    err: { bn: 'অন্তত ৩০ অক্ষরে ঘটনাটি লিখুন', en: 'Describe it in at least 30 characters' },
  },
  {
    k: 'name',
    type: 'text',
    req: true,
    min: 2,
    max: 80,
    auto: 'name',
    label: { bn: 'আপনার পুরো নাম', en: 'Your full name' },
    err: { bn: 'আপনার পুরো নাম লিখুন', en: 'Enter your full name' },
  },
  {
    k: 'phone',
    type: 'tel',
    req: true,
    auto: 'tel',
    label: { bn: 'আপনার মোবাইল নম্বর', en: 'Your mobile number' },
    hint: { bn: 'এই নম্বরে অভিযোগের আপডেট পাঠানো হবে', en: 'Updates on your complaint go to this number' },
    err: phoneErr,
  },
  {
    k: 'channel',
    type: 'radio',
    req: true,
    options: updateChannels,
    label: { bn: 'আপডেট কীভাবে পেতে চান', en: 'How should we update you' },
    err: { bn: 'হোয়াটসঅ্যাপ বা এসএমএস বেছে নিন', en: 'Choose WhatsApp or SMS' },
  },
  {
    k: 'email',
    type: 'email',
    max: 120,
    auto: 'email',
    label: { bn: 'ইমেইল', en: 'E-mail' },
    hint: { bn: 'না দিলেও চলবে', en: 'Optional' },
    err: emailErr,
  },
  {
    k: 'address',
    type: 'textarea',
    req: true,
    min: 15,
    max: 300,
    rows: 3,
    wide: true,
    auto: 'street-address',
    label: { bn: 'আপনার পূর্ণ ঠিকানা', en: 'Your full address' },
    hint: { bn: 'বাসা বা গ্রাম, রাস্তা, ইউনিয়ন বা ওয়ার্ড, উপজেলা, জেলা', en: 'House or village, road, union or ward, upazila, district' },
    err: { bn: 'পূর্ণ ঠিকানা লিখুন, অন্তত ১৫ অক্ষর', en: 'Enter your full address, at least 15 characters' },
  },
  {
    k: 'truth',
    type: 'check',
    req: true,
    wide: true,
    label: {
      bn: 'আমি যা লিখেছি তা আমার জানামতে সত্য। মিথ্যা অভিযোগ গ্রহণযোগ্য নয়, তা আমি জানি।',
      en: 'What I have written is true to my knowledge. I understand false complaints are not accepted.',
    },
    err: { bn: 'পাঠানোর আগে এই ঘরে টিক দিন', en: 'Tick this box before sending' },
  },
];

/* ---------------- Work offer (someone wants to hire us) ---------------- */

export const orgTypes = /** @type {Array<[string, T]>} */ ([
  ['govt', { bn: 'সরকারি দপ্তর', en: 'Government office' }],
  ['local', { bn: 'স্থানীয় সরকার বা স্বায়ত্তশাসিত প্রতিষ্ঠান', en: 'Local government or autonomous body' }],
  ['private', { bn: 'বেসরকারি প্রতিষ্ঠান', en: 'Private company' }],
  ['ngo', { bn: 'এনজিও বা উন্নয়ন সংস্থা', en: 'NGO or development agency' }],
  ['person', { bn: 'ব্যক্তিগত কাজ', en: 'Individual' }],
]);
export const budgets = /** @type {Array<[string, T]>} */ ([
  ['b1', { bn: '৫০ লাখ টাকার কম', en: 'Under Tk 50 lakh' }],
  ['b2', { bn: '৫০ লাখ থেকে ১ কোটি টাকা', en: 'Tk 50 lakh to 1 crore' }],
  ['b3', { bn: '১ থেকে ৫ কোটি টাকা', en: 'Tk 1 to 5 crore' }],
  ['b4', { bn: '৫ কোটি টাকার বেশি', en: 'Over Tk 5 crore' }],
  ['na', { bn: 'এখনো ঠিক হয়নি', en: 'Not decided yet' }],
]);
export const startTimes = /** @type {Array<[string, T]>} */ ([
  ['now', { bn: 'যত দ্রুত সম্ভব', en: 'As soon as possible' }],
  ['m3', { bn: '৩ মাসের মধ্যে', en: 'Within 3 months' }],
  ['later', { bn: '৩ মাস পরে', en: 'After 3 months' }],
  ['tender', { bn: 'দরপত্রের সময়সূচি অনুযায়ী', en: 'As per the tender schedule' }],
]);
export const replyWays = /** @type {Array<[string, T]>} */ ([
  ['call', { bn: 'ফোন', en: 'Phone call' }],
  ['whatsapp', { bn: 'হোয়াটসঅ্যাপ', en: 'WhatsApp' }],
  ['email', { bn: 'ইমেইল', en: 'E-mail' }],
]);
export const workKinds = /** @type {Array<[string, T]>} */ ([
  ...services.map((s) => /** @type {[string, T]} */ ([s.id, s.title])),
  ['other', { bn: 'অন্য কাজ', en: 'Other work' }],
]);

/** @type {Field[]} */
export const enquiryFields = [
  {
    k: 'org',
    type: 'text',
    req: true,
    min: 2,
    max: 120,
    auto: 'organization',
    label: { bn: 'প্রতিষ্ঠান বা দপ্তরের নাম', en: 'Organisation or office' },
    err: { bn: 'প্রতিষ্ঠান বা দপ্তরের নাম লিখুন', en: 'Enter the organisation name' },
  },
  {
    k: 'orgType',
    type: 'select',
    req: true,
    options: orgTypes,
    label: { bn: 'প্রতিষ্ঠানের ধরন', en: 'Type of organisation' },
    err: { bn: 'প্রতিষ্ঠানের ধরন বেছে নিন', en: 'Choose a type' },
  },
  {
    k: 'person',
    type: 'text',
    req: true,
    min: 2,
    max: 80,
    auto: 'name',
    label: { bn: 'যোগাযোগকারীর নাম', en: 'Contact person' },
    err: { bn: 'যোগাযোগকারীর নাম লিখুন', en: 'Enter a contact name' },
  },
  {
    k: 'designation',
    type: 'text',
    max: 80,
    auto: 'organization-title',
    label: { bn: 'পদবি', en: 'Designation' },
    hint: { bn: 'যেমন নির্বাহী প্রকৌশলী', en: 'e.g. Executive Engineer' },
    err: { bn: '৮০ অক্ষরের মধ্যে লিখুন', en: 'Keep it under 80 characters' },
  },
  { k: 'phone', type: 'tel', req: true, auto: 'tel', label: { bn: 'মোবাইল নম্বর', en: 'Mobile number' }, err: phoneErr },
  {
    k: 'email',
    type: 'email',
    max: 120,
    auto: 'email',
    label: { bn: 'ইমেইল', en: 'E-mail' },
    hint: { bn: 'দরপত্র বা নথি পাঠাতে', en: 'For tender papers' },
    err: emailErr,
  },
  {
    k: 'work',
    type: 'select',
    req: true,
    options: workKinds,
    label: { bn: 'কাজের ধরন', en: 'Type of work' },
    err: { bn: 'কাজের ধরন বেছে নিন', en: 'Choose the type of work' },
  },
  {
    k: 'place',
    type: 'text',
    req: true,
    min: 2,
    max: 120,
    label: { bn: 'কাজের স্থান', en: 'Work location' },
    hint: { bn: 'উপজেলা ও জেলা', en: 'Upazila and district' },
    err: { bn: 'কাজের স্থান লিখুন', en: 'Enter the location' },
  },
  {
    k: 'budget',
    type: 'select',
    req: true,
    options: budgets,
    label: { bn: 'আনুমানিক কাজের মূল্য', en: 'Estimated value' },
    err: { bn: 'একটি বেছে নিন', en: 'Choose one' },
  },
  {
    k: 'start',
    type: 'select',
    req: true,
    options: startTimes,
    label: { bn: 'কবে শুরু করতে চান', en: 'When should work start' },
    err: { bn: 'একটি বেছে নিন', en: 'Choose one' },
  },
  {
    k: 'tenderRef',
    type: 'text',
    max: 80,
    wide: true,
    label: { bn: 'দরপত্র আইডি বা স্মারক নম্বর', en: 'Tender ID or memo number' },
    hint: { bn: 'ই-জিপি বা অফিস দরপত্র হলে', en: 'If it is an e-GP or office tender' },
    err: { bn: '৮০ অক্ষরের মধ্যে লিখুন', en: 'Keep it under 80 characters' },
  },
  {
    k: 'details',
    type: 'textarea',
    req: true,
    min: 20,
    max: 3000,
    rows: 6,
    wide: true,
    label: { bn: 'কাজের বিবরণ', en: 'Describe the work' },
    hint: { bn: 'পরিমাণ, মাপ, বিশেষ শর্ত বা সময়সীমা', en: 'Quantities, sizes, special conditions or deadlines' },
    err: { bn: 'অন্তত ২০ অক্ষরে কাজটি লিখুন', en: 'Describe the work in at least 20 characters' },
  },
  {
    k: 'reply',
    type: 'radio',
    req: true,
    options: replyWays,
    label: { bn: 'কীভাবে উত্তর দেব', en: 'How should we reply' },
    err: { bn: 'একটি বেছে নিন', en: 'Choose one' },
  },
  {
    k: 'docs',
    type: 'check',
    wide: true,
    label: {
      bn: 'প্রতিষ্ঠানের কাগজপত্রও পাঠাবেন: প্রোফাইল, ট্রেড লাইসেন্স, টিআইএন, ভ্যাট নিবন্ধন, এনলিস্টমেন্ট সনদ ও ব্যাংক সলভেন্সি',
      en: 'Also send your papers: company profile, trade licence, TIN, VAT registration, enlistment certificate and bank solvency',
    },
    err: { bn: '', en: '' },
  },
];

/* ---------------- Checking ---------------- */

/** Today in Dhaka as YYYY-MM-DD (same answer in the browser and on the server). */
export const dhakaToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });

/**
 * Check and clean one submission. Unknown keys are dropped; text is trimmed and length-capped.
 * @param {Field[]} fields
 * @param {Record<string, unknown>} input
 * @returns {{ok: true, v: Record<string, any>} | {ok: false, bad: string[]}}
 */
export function validate(fields, input) {
  /** @type {Record<string, any>} */
  const v = {};
  /** @type {string[]} */
  const bad = [];
  for (const f of fields) {
    const raw = input?.[f.k];
    if (f.type === 'check') {
      v[f.k] = raw === true || raw === 'on' || raw === '1' || raw === 1;
      if (f.req && !v[f.k]) bad.push(f.k);
      continue;
    }
    let s = typeof raw === 'string' || typeof raw === 'number' ? String(raw).trim() : '';
    if (f.type === 'tel') s = normPhone(s);
    if (f.type === 'email') s = s.toLowerCase();
    if (f.type === 'date') s = toAscii(s);
    if (f.type !== 'textarea') s = s.replace(/\s+/g, ' ');
    // Strip control characters except line breaks in long text.
    // eslint-disable-next-line no-control-regex
    s = s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
    v[f.k] = s;
    if (!s) {
      if (f.req) bad.push(f.k);
      continue;
    }
    const len = [...s].length;
    const ok =
      f.type === 'tel'
        ? PHONE_RE.test(s)
        : f.type === 'email'
          ? EMAIL_RE.test(s) && len <= (f.max ?? 120)
          : f.type === 'select' || f.type === 'radio'
            ? (f.options ?? []).some(([o]) => o === s)
            : f.type === 'date'
              ? DATE_RE.test(s) && s >= '2000-01-01' && s <= dhakaToday()
              : len >= (f.min ?? 0) && len <= (f.max ?? 200);
    if (!ok) bad.push(f.k);
  }
  return bad.length ? { ok: false, bad } : { ok: true, v };
}

/* ---------------- Complaint tracking ---------------- */

/** Letters and digits that are hard to confuse when read out over the phone. */
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** Random tracking number like NB-7K3QX9MP. Random, so nobody can guess another person's number. */
export function newTrackingCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return `NB-${[...bytes].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join('')}`;
}
export const CODE_RE = /^NB-[A-HJKMNP-Z2-9]{8}$/;
/** Tidy what a person types: any case, spaces, Bangla digits, missing "NB-". */
export function normCode(/** @type {unknown} */ s) {
  const t = toAscii(s)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  return `NB-${t.startsWith('NB') ? t.slice(2) : t}`;
}

/**
 * The text sent to the complainant on WhatsApp or SMS when their complaint is updated.
 * @param {{code: string, status: string, note?: string, lang?: string}} u
 * @param {string} trackUrl
 */
export function updateMessage(u, trackUrl) {
  const st = complaintStatus[u.status] ?? complaintStatus.received;
  if (u.lang === 'en')
    return `Nyajjo Bazar Limited: your complaint ${u.code} is now "${st.en}".${u.note ? ` ${u.note}` : ''} You can check it any time at ${trackUrl}`;
  return `ন্যায্য বাজার লিমিটেড: আপনার অভিযোগ ${u.code} এর বর্তমান অবস্থা "${st.bn}"।${u.note ? ` ${u.note}` : ''} যেকোনো সময় দেখতে পারবেন: ${trackUrl}`;
}

/* ---------------- Videos ---------------- */

/** YouTube video id from a watch, short, shorts or embed link, or null. */
export function youtubeId(/** @type {unknown} */ url) {
  const s = String(url ?? '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?:[?&#/].*)?$/);
  return m ? m[1] : null;
}
