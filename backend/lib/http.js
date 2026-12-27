// @ts-check
/** Small HTTP helpers shared by every API route. */

const base = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
};

export const json = (/** @type {unknown} */ data, status = 200, /** @type {Record<string,string>} */ extra = {}) =>
  new Response(status === 204 ? null : JSON.stringify(data), { status, headers: { ...base, ...extra } });

export const fail = (/** @type {number} */ status, /** @type {string} */ error) => json({ error }, status);

/** Read a JSON body with a size cap. Returns null if it is missing, too large or not JSON. */
export async function readJson(/** @type {Request} */ req, max = 16_384) {
  if (!(req.headers.get('content-type') ?? '').includes('application/json')) return null;
  const len = Number(req.headers.get('content-length') ?? '0');
  if (len > max) return null;
  const text = await req.text();
  if (text.length > max) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

/** Reject cross-site writes: the browser always sends Origin on POST/PUT/DELETE. */
export function sameOrigin(/** @type {Request} */ req) {
  const origin = req.headers.get('origin');
  return !!origin && origin === new URL(req.url).origin;
}

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Trimmed string limited to `max` characters; control characters removed. */
export function str(/** @type {unknown} */ v, max = 200) {
  if (typeof v !== 'string') return '';
  return v.replace(CONTROL, '').trim().slice(0, max);
}

export const isDate = (/** @type {string} */ s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

export const newId = (/** @type {string} */ prefix) => `${prefix}${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;

export async function sha256Hex(/** @type {string} */ s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
