# লাইভ করার ধাপ (Cloudflare Pages)

খরচ: ডোমেইন বছরে আনুমানিক ১০-১৫ ডলার। Cloudflare Pages, D1, Access (৫০ জন পর্যন্ত) ও Turnstile ফ্রি প্ল্যানেই চলে।

## ১. ডোমেইন ও Cloudflare অ্যাকাউন্ট

1. cloudflare.com-এ অ্যাকাউন্ট খুলুন, **2FA চালু করুন**।
2. Cloudflare Registrar (বা Namecheap) থেকে `nyajjobazar.com` কিনুন। অন্য জায়গা থেকে কিনলে নেমসার্ভার Cloudflare-এ দিন।
3. রেজিস্ট্রারে **Domain lock** ও **2FA** চালু রাখুন।

## ২. কোড GitHub-এ রাখুন

1. GitHub-এ একটি **private** repository বানান, এই ফোল্ডারের সব ফাইল push করুন।
2. GitHub অ্যাকাউন্টে 2FA চালু করুন। CI (`.github/workflows/ci.yml`) প্রতিবার lint, type check ও build চালাবে।

## ৩. ডাটাবেস (D1)

```bash
npm install
npx wrangler login
npx wrangler d1 create nyajjo-bazar          # যে database_id দেখাবে, wrangler.toml-এ বসান
npx wrangler d1 execute nyajjo-bazar --remote --file=backend/database/schema.sql
npx wrangler d1 execute nyajjo-bazar --remote --file=backend/database/seed.sql   # ঐচ্ছিক: নমুনা তথ্য দিয়ে শুরু
```

## ৪. Pages প্রজেক্ট

1. Cloudflare ড্যাশবোর্ড -> Workers & Pages -> Create -> Pages -> GitHub repo যুক্ত করুন।
2. Build command: `npm run build`, Output: `dist`
3. Settings -> Bindings -> D1 -> নাম `DB`, ডাটাবেস `nyajjo-bazar`।
   R2 -> আগে R2 -> Create bucket `nyajjo-bazar-media` বানান, তারপর Binding নাম `MEDIA`। (ফ্রি: ১০ জিবি পর্যন্ত, ডাউনলোড খরচ নেই)
4. Custom domains -> `nyajjobazar.com` ও `www.nyajjobazar.com` যোগ করুন।

## ৫. অ্যাডমিন সুরক্ষা (Cloudflare Access - ইমেইল কোড)

1. ড্যাশবোর্ড -> Zero Trust -> একটি team name দিন (যেমন `nyajjobazar` -> `nyajjobazar.cloudflareaccess.com`)।
2. Settings -> Authentication -> Login methods -> **One-time PIN** যোগ করুন।
3. Access -> Applications -> Add -> **Self-hosted**:
   - Domain: `nyajjobazar.com`, Path: `admin` - এবং আরেকটি path `api/admin` (একই application-এ দুটি destination)
   - Session duration: 12 ঘণ্টা
   - Policy: Action **Allow**, Include -> **Emails** -> `nyajjobazaradmin@gmail.com` (শুধু এটাই)
4. Application-এর **Audience (AUD) Tag** কপি করুন।
5. `wrangler.toml`-এ `ACCESS_TEAM_DOMAIN` ও `ACCESS_AUD` বসান, তারপর গোপন মানগুলো দিন:

```bash
npx wrangler pages secret put ADMIN_EMAIL       # nyajjobazaradmin@gmail.com
npx wrangler pages secret put IP_SALT           # যেকোনো লম্বা এলোমেলো লেখা
npx wrangler pages secret put PII_KEY           # openssl rand -base64 32 দিয়ে বানানো কী
# PII_KEY অভিযোগকারীর তথ্য এনক্রিপ্ট করে। এর একটি কপি কাগজে বা পাসওয়ার্ড ম্যানেজারে রাখুন।
# কী হারালে পুরোনো অভিযোগ আর পড়া যাবে না। কী বদলালেও একই কথা।
```

## ৬. যোগাযোগ ফর্মের বট-চেক (Turnstile)

1. ড্যাশবোর্ড -> Turnstile -> Add widget -> ডোমেইন `nyajjobazar.com`, মোড Managed।
2. Site key -> `shared/config.js`-এর `turnstileSiteKey`-তে বসান (এটা প্রকাশ্য, সমস্যা নেই)।
3. Secret key -> `npx wrangler pages secret put TURNSTILE_SECRET`

## ৭. ভিড় ও আক্রমণ সামলানো

- Security -> WAF -> **Rate limiting rule**: path `/api/contact` এ প্রতি IP-তে ১০ সেকেন্ডে ৫টির বেশি অনুরোধ হলে ব্লক।
- Security -> Bots -> **Bot Fight Mode** চালু।
- SSL/TLS -> **Full (strict)**, **Always Use HTTPS** চালু।
- স্ট্যাটিক পেজ Cloudflare-এর সারা বিশ্বের সার্ভার থেকে যায়, তাই একসাথে অনেক মানুষ ঢুকলেও সাইট ধীর হয় না।

## ৮. অফিসিয়াল ইমেইল (পরে, ঐচ্ছিক)

ডোমেইন কেনার পর `info@nyajjobazar.com` বানানো ভালো (Zoho Mail বা Google Workspace), সাথে SPF, DKIM ও DMARC রেকর্ড -
এতে কেউ কোম্পানির নামে ভুয়া ইমেইল পাঠাতে পারবে না। তখন `shared/config.js`-এ ইমেইল বদলে দিন।

## ৯. প্রকল্পের অগ্রগতি দেওয়া

1. অ্যাডমিন প্যানেল -> প্রকল্প -> প্রকল্পের পাশে "অগ্রগতি"।
2. তারিখ, মোট কাজ কত শতাংশ শেষ আর কী কাজ হয়েছে লিখে "আপডেট যোগ করুন"।
3. ধাপের অবস্থা বদলান বা নতুন ধাপ যোগ করুন, চাইলে বাজেটের ঘরগুলো পূরণ করুন, তারপর "ধাপ ও বাজেট সংরক্ষণ করুন"।
4. ওয়েবসাইটে প্রকল্পের পেজ এক মিনিটের মধ্যে নিজে থেকে বদলে যায়। বাজেট কখনো ওয়েবসাইটে যায় না।

## ১০. অভিযোগ বাক্স ও আপডেট পাঠানো

- অভিযোগ দেখার দায়িত্ব শুধু একজন নির্দিষ্ট কর্মকর্তার কাছে রাখুন। অ্যাডমিন ইমেইল সেই ব্যক্তির হাতেই থাকবে।
- অভিযোগের জন্য আলাদা ঠিকানা (যেমন `complaint@nyajjobazar.com`) চাইলে Email Routing দিয়ে বানান এবং `frontend/pages/forms-pages.js`-এ ইমেইল ঠিকানাটি বদলান।
- এখন আপডেট পাঠানো হয় অ্যাডমিনের ফোন থেকে এক চাপে (হোয়াটসঅ্যাপ বা এসএমএস অ্যাপ লেখা বার্তাসহ খোলে)। এতে কোনো খরচ নেই।
- পরে নিজে নিজে পাঠাতে চাইলে WhatsApp Business Platform (প্রতি বার্তায় Meta-র চার্জ) বা কোনো বাংলাদেশি এসএমএস গেটওয়ে লাগবে। তখন `backend/admin/complaints.js`-এ পাঠানোর অংশ যোগ করতে হবে।
- গোপনীয়তা নীতিতে লেখা আছে: অভিযোগ নিষ্পত্তির পর সর্বোচ্চ ২৪ মাস রাখা হবে। সময়মতো পুরোনো অভিযোগ মুছে দিন।

## ১১. লাইভ প্রশ্ন (চ্যাট)

- আলাদা কিছু সেট করতে হয় না: চ্যাটের টেবিল `backend/database/schema.sql`-এ আছে, বট-চেক Turnstile দিয়েই হয়।
- অফিস সময়ে কেউ একজন অ্যাডমিন প্যানেলের "লাইভ প্রশ্ন" খুলে রাখুন। ট্যাব খোলা থাকলে প্রতি ৫ সেকেন্ডে নতুন প্রশ্ন আসে আর ট্যাবের নামে সংখ্যা দেখায়।
- অফিস সময় বদলালে `shared/config.js`-এর `hours` আর `shared/chat.js`-এর `officeOpen` দুটোই বদলান।
- স্বয়ংক্রিয় উত্তরগুলো `shared/chat.js`-এর `quickAnswers`-এ।
- কাজ শেষ হলে চ্যাট "শেষ" করুন, আর ১২ মাসের পুরোনো চ্যাট মুছে দিন (গোপনীয়তা নীতিতে তাই লেখা)।
- খরচ: প্রতিটি খোলা চ্যাট বক্স ৪ সেকেন্ডে একবার D1 পড়ে। ফ্রি সীমা দিনে ৫০ লাখ পড়া, সাধারণ ভিড়ে এর ধারেকাছেও যাবে না।

## লাইভের আগে চেকলিস্ট

- [ ] নমুনা প্রকল্প, যন্ত্রপাতির সংখ্যা, চাকরির পোস্ট আসল তথ্য দিয়ে বদলানো
- [ ] ফোন নম্বর `01000000000` ও হোয়াটসঅ্যাপ নম্বর `8801000000000` বদলানো (`shared/config.js`)
- [ ] লাইসেন্স পেজে আসল নম্বরগুলো যুক্ত
- [ ] `config.js`-এ ম্যাপের স্থানাঙ্ক অফিসের ঠিক জায়গায়
- [ ] Nikosh ফন্টের বাণিজ্যিক ব্যবহারের অনুমতি নেওয়া, অথবা শিরোনাম SolaimanLipi করা (README-এর "ফন্ট" অংশ)
- [ ] `/admin` খুললে Cloudflare-এর ইমেইল পেজ আসছে, অন্য ইমেইলে ঢোকা যাচ্ছে না
- [ ] securityheaders.com-এ সাইট টেস্ট করে A বা A+

## লোকালি চালানো (API সহ)

```bash
npm run build
npx wrangler d1 execute nyajjo-bazar --local --file=backend/database/schema.sql
npx wrangler d1 execute nyajjo-bazar --local --file=backend/database/seed.sql
# সার্ভারের পরীক্ষা (লোকাল D1 ও R2-তে): npm run test:api
npx wrangler pages dev dist
```

শুধু ডেমো দেখতে: `npm run dev` -> http://localhost:5173 (অ্যাডমিন: `/admin/`, ডেমো কোড `246810`)।
