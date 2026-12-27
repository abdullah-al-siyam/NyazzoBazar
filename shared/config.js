// @ts-check
/**
 * Site-wide settings. Change contact details here only - every page reads from this file.
 * Values marked "demo" must be replaced with real ones before going live.
 */
export const site = {
  domain: 'https://nyajjobazar.com',
  name: { bn: 'ন্যায্য বাজার লিমিটেড', en: 'Nyajjo Bazar Limited' },
  short: { bn: 'ন্যায্য বাজার', en: 'Nyajjo Bazar' },
  /** Company slogan - checked online on 27 Dec 2026: no other company uses it. */
  slogan: { bn: 'প্রতিটি ইটে ন্যায্যতা', en: 'Fairness in every brick' },
  tagline: {
    bn: 'প্রথম শ্রেণীর ঠিকাদার ও প্রকৌশল সেবা প্রতিষ্ঠান',
    en: 'First-class contractor and engineering services firm',
  },
  // demo: 11-digit placeholder number
  phone: '01000000000',
  // demo: WhatsApp number in international form (880 + 10 digits without the leading 0)
  whatsapp: '8801000000000',
  email: 'nyajjobazarinfo@gmail.com',
  address: {
    bn: 'বাসা নং ১৪২, ফ্ল্যাট ৩/বি, চায়না বিল্ডিং গলি, আজিমপুর, ঢাকা',
    en: 'House 142, Flat 3/B, China Building Goli, Azimpur, Dhaka',
  },
  hours: { bn: 'শনি থেকে বৃহস্পতিবার, সকাল ৯টা থেকে সন্ধ্যা ৬টা', en: 'Saturday to Thursday, 9 am to 6 pm' },
  // Approximate point for Azimpur, Dhaka. Fine-tune once the exact building is pinned.
  geo: { lat: 23.7286, lon: 90.3857 },
  mapsQuery: 'Azimpur China Building Goli, Dhaka',
  founded: 2026,
};

/**
 * Public Cloudflare Turnstile site key (safe to publish). The secret key lives only in
 * Cloudflare as TURNSTILE_SECRET. "1x00000000000000000000AA" is Cloudflare's test key.
 */
export const turnstileSiteKey = '1x00000000000000000000AA';

/**
 * Offline demo login only. The demo build stores a SHA-256 hash of DEMO_ADMIN_EMAIL, never
 * the address itself. The real site ships no admin address at all: Cloudflare Access checks
 * it before the admin page loads, and the API checks it again on every request.
 */
export const demoAdminCode = '246810';
