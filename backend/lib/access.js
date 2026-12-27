// @ts-check
/**
 * Verifies the Cloudflare Access token on admin requests.
 * Cloudflare Access already blocks everyone but the admin e-mail at the edge; this second check
 * means the API stays closed even if the Access application were removed or misconfigured.
 */

/** @typedef {{ACCESS_TEAM_DOMAIN: string, ACCESS_AUD: string, ADMIN_EMAIL: string}} AccessEnv */

/** @type {{keys: any[], at: number} | null} */
let certCache = null;

const b64urlToBytes = (/** @type {string} */ s) => {
  const b = atob(
    s
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(s.length / 4) * 4, '='),
  );
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};
const b64urlJson = (/** @type {string} */ s) => JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));

async function certs(/** @type {string} */ team) {
  if (certCache && Date.now() - certCache.at < 10 * 60_000) return certCache.keys;
  const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error('certs unavailable');
  const body = /** @type {{keys: any[]}} */ (await res.json());
  certCache = { keys: body.keys ?? [], at: Date.now() };
  return certCache.keys;
}

function tokenFrom(/** @type {Request} */ req) {
  const h = req.headers.get('cf-access-jwt-assertion');
  if (h) return h;
  const m = (req.headers.get('cookie') ?? '').match(/(?:^|;\s*)CF_Authorization=([^;]+)/);
  return m ? m[1] : '';
}

/**
 * @param {Request} req
 * @param {AccessEnv} env
 * @returns {Promise<{email: string} | null>}
 */
export async function verifyAdmin(req, env) {
  const team = env.ACCESS_TEAM_DOMAIN;
  const admin = (env.ADMIN_EMAIL ?? '').trim().toLowerCase();
  if (!team || !env.ACCESS_AUD || !admin) return null; // fail closed when not configured
  const token = tokenFrom(req);
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const [h, p, s] = parts;
    const header = b64urlJson(h);
    const payload = b64urlJson(p);
    if (header.alg !== 'RS256') return null;
    const jwk = (await certs(team)).find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(s), new TextEncoder().encode(`${h}.${p}`));
    if (!ok) return null;
    const now = Math.floor(Date.now() / 1000);
    const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!aud.includes(env.ACCESS_AUD)) return null;
    if (payload.iss !== `https://${team}`) return null;
    if (typeof payload.exp !== 'number' || payload.exp < now) return null;
    if (typeof payload.nbf === 'number' && payload.nbf > now + 60) return null;
    const email = String(payload.email ?? '').toLowerCase();
    return email === admin ? { email } : null;
  } catch {
    return null;
  }
}
