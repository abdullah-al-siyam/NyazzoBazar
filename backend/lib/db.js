// @ts-check
/** Row ↔ object mapping and input validation for the D1 tables. */
import { noticeCategories, projectStatus, services } from '../../shared/content.js';
import { str, isDate } from './http.js';
import { orgTypes, normPhone, PHONE_RE, EMAIL_RE, youtubeId } from '../../shared/forms.js';
import { milestoneStates } from '../../shared/progress.js';

const MS_STATES = Object.keys(milestoneStates);

const NOTICE_CATS = Object.keys(noticeCategories);
const PROJECT_STATUS = Object.keys(projectStatus);
const SERVICE_IDS = services.map((s) => s.id);

export const noticeFromRow = (/** @type {any} */ r) => ({
  id: r.id,
  date: r.date,
  category: r.category,
  ticker: !!r.ticker,
  highlight: !!r.highlight,
  title: { bn: r.title_bn, en: r.title_en },
  body: { bn: r.body_bn, en: r.body_en },
});

const parseJson = (/** @type {unknown} */ s, /** @type {any} */ fallback) => {
  try {
    return JSON.parse(String(s));
  } catch {
    return fallback;
  }
};

export const updateFromRow = (/** @type {any} */ r) => ({ id: r.id, date: r.date, progress: r.progress, note: { bn: r.note_bn, en: r.note_en } });

/**
 * Project for the admin (with the private budget) or, with `priv` false, for the website.
 * @param {any} r row @param {any[]} updates rows from project_updates @param {boolean} priv
 */
export const projectFromRow = (r, updates = [], priv = false) => ({
  ...(priv ? { budget: parseJson(r.budget, {}) } : {}),
  tender: { bn: r.tender_bn ?? '', en: r.tender_en ?? '' },
  plan: { bn: r.plan_bn ?? '', en: r.plan_en ?? '' },
  start: r.start_date ?? '',
  end: r.end_date ?? '',
  progress: r.progress ?? 0,
  milestones: parseJson(r.milestones, []),
  updates: updates.filter((u) => u.project_id === r.id).map(updateFromRow),
  id: r.id,
  category: r.category,
  status: r.status,
  year: r.year,
  title: { bn: r.title_bn, en: r.title_en },
  client: { bn: r.client_bn, en: r.client_en },
  location: { bn: r.location_bn, en: r.location_en },
  value: { bn: r.value_bn, en: r.value_en },
});

export const messageFromRow = (/** @type {any} */ r) => ({
  id: r.id,
  date: r.date,
  name: r.name,
  org: r.org,
  phone: r.phone,
  email: r.email,
  topic: r.topic,
  message: r.message,
  read: !!r.read,
});

const pair = (/** @type {any} */ o, /** @type {number} */ max) => ({ bn: str(o?.bn, max), en: str(o?.en, max) });

/** @returns {{ok: true, v: any} | {ok: false, error: string}} */
export function cleanNotice(/** @type {any} */ b) {
  const v = {
    date: str(b.date, 10),
    category: str(b.category, 20),
    ticker: b.ticker ? 1 : 0,
    highlight: b.highlight ? 1 : 0,
    title: pair(b.title, 160),
    body: pair(b.body, 1000),
  };
  if (!isDate(v.date)) return { ok: false, error: 'date must be YYYY-MM-DD' };
  if (!NOTICE_CATS.includes(v.category)) return { ok: false, error: 'unknown category' };
  if (!v.title.bn) return { ok: false, error: 'Bangla title is required' };
  return { ok: true, v };
}

/** @returns {{ok: true, v: any} | {ok: false, error: string}} */
export function cleanProject(/** @type {any} */ b) {
  const year = Number(b.year);
  const v = {
    category: str(b.category, 20),
    status: str(b.status, 20),
    year: Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : null,
    title: pair(b.title, 160),
    client: pair(b.client, 120),
    location: pair(b.location, 80),
    value: pair(b.value, 40),
    tender: pair(b.tender, 120),
    plan: pair(b.plan, 1500),
    start: str(b.start, 10),
    end: str(b.end, 10),
    milestones: JSON.stringify(
      (Array.isArray(b.milestones) ? b.milestones : [])
        .slice(0, 30)
        .map((/** @type {any} */ m) => ({ title: pair(m?.title, 120), state: MS_STATES.includes(m?.state) ? m.state : 'todo' }))
        .filter((/** @type {any} */ m) => m.title.bn),
    ),
    budget: JSON.stringify(
      Object.fromEntries(['contract', 'spent', 'received'].map((k) => [k, Math.max(0, Math.min(1e11, Math.round(Number(b.budget?.[k]) || 0)))])),
    ),
  };
  if (!SERVICE_IDS.includes(v.category)) return { ok: false, error: 'unknown category' };
  for (const d of [v.start, v.end]) if (d && !isDate(d)) return { ok: false, error: 'date must be YYYY-MM-DD' };
  if (v.start && v.end && v.end < v.start) return { ok: false, error: 'finish is before start' };
  if (!PROJECT_STATUS.includes(v.status)) return { ok: false, error: 'unknown status' };
  if (!v.title.bn) return { ok: false, error: 'Bangla title is required' };
  return { ok: true, v };
}

const ORG_TYPES = orgTypes.map(([k]) => k);

export const clientFromRow = (/** @type {any} */ r) => ({
  id: r.id,
  name: { bn: r.name_bn, en: r.name_en },
  type: r.type,
  since: r.since,
  person: r.person,
  phone: r.phone,
  email: r.email,
  address: r.address,
  note: r.note,
  public: !!r.public,
});

/** @returns {{ok: true, v: any} | {ok: false, error: string}} */
export function cleanClient(/** @type {any} */ b) {
  const since = Number(b.since);
  const v = {
    name: pair(b.name, 160),
    type: str(b.type, 20),
    since: Number.isInteger(since) && since >= 1990 && since <= 2100 ? since : null,
    person: str(b.person, 80),
    phone: normPhone(str(b.phone, 20)),
    email: str(b.email, 120).toLowerCase(),
    address: str(b.address, 300),
    note: str(b.note, 1000),
    public: b.public ? 1 : 0,
  };
  if (!v.name.bn) return { ok: false, error: 'Bangla name is required' };
  if (!ORG_TYPES.includes(v.type)) return { ok: false, error: 'unknown type' };
  if (v.phone && !PHONE_RE.test(v.phone)) return { ok: false, error: 'phone' };
  if (v.email && !EMAIL_RE.test(v.email)) return { ok: false, error: 'email' };
  return { ok: true, v };
}

export const videoFromRow = (/** @type {any} */ r) => ({
  id: r.id,
  title: { bn: r.title_bn, en: r.title_en },
  project: r.project,
  kind: r.kind,
  src: r.src,
  date: r.date,
  published: !!r.published,
});

export const MEDIA_KEY = /^v\/[a-z0-9]{24}\.(?:mp4|webm)$/;

/** @returns {{ok: true, v: any} | {ok: false, error: string}} */
export function cleanVideo(/** @type {any} */ b) {
  const kind = b.kind === 'file' ? 'file' : 'youtube';
  const v = {
    title: pair(b.title, 160),
    project: str(b.project, 40),
    kind,
    src: kind === 'file' ? str(b.src, 60) : (youtubeId(b.src) ?? ''),
    date: str(b.date, 10),
    published: b.published ? 1 : 0,
  };
  if (!v.title.bn) return { ok: false, error: 'Bangla title is required' };
  if (!isDate(v.date)) return { ok: false, error: 'date must be YYYY-MM-DD' };
  if (kind === 'file' ? !MEDIA_KEY.test(v.src) : !v.src) return { ok: false, error: 'video link or file is not valid' };
  return { ok: true, v };
}

export const enquiryFromRow = (/** @type {any} */ r) => ({
  id: r.id,
  date: r.date,
  org: r.org,
  orgType: r.org_type,
  person: r.person,
  designation: r.designation,
  phone: r.phone,
  email: r.email,
  work: r.work,
  place: r.place,
  budget: r.budget,
  start: r.start,
  tenderRef: r.tender_ref,
  details: r.details,
  reply: r.reply,
  docs: !!r.docs,
  read: !!r.read,
});

/** @returns {{ok: true, v: any} | {ok: false, error: string}} */
export function cleanUpdate(/** @type {any} */ b) {
  const n = Number(b?.progress);
  const v = { date: str(b?.date, 10), progress: Math.round(n), note: pair(b?.note, 500) };
  if (!isDate(v.date)) return { ok: false, error: 'date must be YYYY-MM-DD' };
  if (!Number.isFinite(n) || v.progress < 0 || v.progress > 100) return { ok: false, error: 'progress must be 0 to 100' };
  if (v.note.bn.length < 3) return { ok: false, error: 'Bangla note is required' };
  return { ok: true, v };
}
