// @ts-check
/**
 * Live Q&A chat: rules shared by the chat box (frontend/app/chat.js), the admin panel and the API
 * (backend/api/chat.js), so all three agree on limits, office hours and the quick answers.
 */
import { site } from './config.js';
import { holidays2027 } from './holidays.js';

/** @typedef {{bn: string, en: string}} T */

export const CHAT_TEXT_MAX = 1000;
/** How often an open chat box asks for new replies, in milliseconds. */
export const CHAT_POLL_MS = 4000;

/** Text of one message: trimmed, control characters removed (line breaks kept), capped. */
export function cleanChatText(/** @type {unknown} */ s) {
  return [
    ...String(s ?? '')
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f]/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
  ]
    .slice(0, CHAT_TEXT_MAX)
    .join('');
}

/**
 * Is the office open now (Dhaka time)? Saturday to Thursday, 9 am to 6 pm, not on government holidays.
 * @param {Date} [now]
 */
export function officeOpen(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dhaka',
      weekday: 'short',
      hour: 'numeric',
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  const hour = Number(parts.hour) % 24;
  if (parts.weekday === 'Fri') return false;
  if (holidays2027.some((h) => h.date === date && h.type === 'gen')) return false;
  return hour >= 9 && hour < 18;
}

/**
 * Common questions answered at once, without waiting for a person. Shown as "automatic answer".
 * `page` links to the page with the full information.
 * @type {Array<{q: T, a: T, page: string}>}
 */
export const quickAnswers = [
  {
    q: { bn: 'আপনারা কী কী কাজ করেন?', en: 'What work do you do?' },
    a: {
      bn: 'ভবন, সড়ক, ব্রিজ ও কালভার্ট, পানি ও ড্রেনেজ, ইলেকট্রিক্যাল আর মেরামতের কাজ করি। সরকারি দরপত্র আর বেসরকারি কাজ দুটোই নিই।',
      en: 'Buildings, roads, bridges and culverts, water and drainage, electrical and repair work. We take both government tenders and private jobs.',
    },
    page: 'services',
  },
  {
    q: { bn: 'আমরা একটা কাজ দিতে চাই', en: 'We want to give you a job' },
    a: {
      bn: '"কাজ দিন" পেজে কাজের তথ্য পাঠান, অথবা এখনই ফোন করুন। চাইলে এখানেই কাজের বিবরণ লিখুন, একজন প্রকৌশলী উত্তর দেবেন।',
      en: 'Send the details on the Hire us page or call us now. You can also describe the work here and an engineer will reply.',
    },
    page: 'hire',
  },
  {
    q: { bn: 'অফিস কোথায়, কখন খোলা?', en: 'Where is the office and when is it open?' },
    a: { bn: `${site.address.bn}। ${site.hours.bn}।`, en: `${site.address.en}. ${site.hours.en}.` },
    page: 'contact',
  },
  {
    q: { bn: 'দরপত্রের কাগজপত্র দেখতে চাই', en: 'I need your tender papers' },
    a: {
      bn: 'লাইসেন্স ও কমপ্লায়েন্স পেজে সব কাগজের তালিকা আছে। কপি দরকার হলে এখানে লিখুন, ইমেইলে পাঠানো হবে।',
      en: 'The licences page lists every paper. If you need copies, ask here and we will e-mail them.',
    },
    page: 'compliance',
  },
  {
    q: { bn: 'চলমান কাজের অগ্রগতি জানতে চাই', en: 'How far along is a project?' },
    a: {
      bn: 'প্রকল্প পেজে প্রতিটি কাজের অগ্রগতি, ধাপ আর তারিখসহ আপডেট আছে।',
      en: 'The projects page shows progress, stages and dated updates for every job.',
    },
    page: 'projects',
  },
  {
    q: { bn: 'আমি অভিযোগ করতে চাই', en: 'I want to make a complaint' },
    a: {
      bn: 'গোপনে অভিযোগ করতে অভিযোগ বাক্স ব্যবহার করুন। সেখানে আপনার পরিচয় গোপন থাকে আর অভিযোগ নম্বর দিয়ে অগ্রগতি দেখা যায়।',
      en: 'Please use the complaint box. Your identity stays private there and you can follow progress with a complaint number.',
    },
    page: 'complaint',
  },
  {
    q: { bn: 'চাকরির খোঁজ', en: 'Jobs' },
    a: { bn: 'খালি পদ আর আবেদনের নিয়ম ক্যারিয়ার পেজে আছে।', en: 'Open roles and how to apply are on the careers page.' },
    page: 'careers',
  },
];

/** The two details asked before a person can write: so a reply is never lost, we can also call back. */
export const chatStartFields = /** @type {import('./forms.js').Field[]} */ ([
  {
    k: 'name',
    type: 'text',
    req: true,
    min: 2,
    max: 80,
    auto: 'name',
    label: { bn: 'আপনার নাম', en: 'Your name' },
    err: { bn: 'আপনার নাম লিখুন', en: 'Enter your name' },
  },
  {
    k: 'phone',
    type: 'tel',
    req: true,
    auto: 'tel',
    label: { bn: 'মোবাইল নম্বর', en: 'Mobile number' },
    err: { bn: '১১ সংখ্যার মোবাইল নম্বর লিখুন', en: 'Enter an 11-digit mobile number' },
  },
]);
