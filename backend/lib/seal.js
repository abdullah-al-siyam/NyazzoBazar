// @ts-check
/**
 * Encryption at rest for personal details (complaints).
 * AES-256-GCM with a key that exists only as the PII_KEY secret: a copy of the database alone,
 * or a look at it in the dashboard, shows nothing readable. Every record gets its own random IV.
 * Make the key once with:  openssl rand -base64 32
 */

/** @type {Map<string, CryptoKey>} */
const cache = new Map();

const toB64 = (/** @type {Uint8Array} */ b) => btoa(String.fromCharCode(...b));
const fromB64 = (/** @type {string} */ s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** @returns {Promise<CryptoKey | null>} null when the secret is missing or not 32 bytes (callers fail closed). */
export async function piiKey(/** @type {{PII_KEY?: string}} */ env) {
  const raw = (env.PII_KEY ?? '').trim();
  if (!raw) return null;
  const hit = cache.get(raw);
  if (hit) return hit;
  let bytes;
  try {
    bytes = fromB64(raw);
  } catch {
    return null;
  }
  if (bytes.length !== 32) return null;
  const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
  cache.set(raw, key);
  return key;
}

/** Encrypt any JSON value to "v1.<iv>.<ciphertext>". */
export async function seal(/** @type {CryptoKey} */ key, /** @type {unknown} */ value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(value))));
  return `v1.${toB64(iv)}.${toB64(ct)}`;
}

/** Decrypt a value made by seal(). Throws if it was changed or the key is wrong. */
export async function unseal(/** @type {CryptoKey} */ key, /** @type {string} */ box) {
  const [v, iv, ct] = String(box).split('.');
  if (v !== 'v1' || !iv || !ct) throw new Error('bad box');
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, key, fromB64(ct));
  return JSON.parse(new TextDecoder().decode(plain));
}
