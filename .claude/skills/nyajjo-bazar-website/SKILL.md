---
name: nyajjo-bazar-website
description: Work on the Nyajjo Bazar Limited (ন্যায্য বাজার লিমিটেড) company website - a bilingual Bangla/English contractor site on Cloudflare Pages with a hidden admin panel. Use it for any change to its pages, design, logo, notices, projects, holiday calendar, admin panel, API, security or deployment, and whenever the user mentions Nyajjo Bazar, the contractor website, the demo link for his brother, or asks to test the site, even if they only describe a small visual tweak.
---

# Nyajjo Bazar website

A static, framework-free site: templates in plain JavaScript build HTML for Bangla (`/`) and English (`/en/`),
a small Cloudflare Pages Functions API with a D1 database serves notices, projects and contact messages,
and Cloudflare Access guards the admin. The same code also builds an offline demo that keeps data in the
browser, which is what gets shown as the shareable prototype.

## Where things live

| What                                                       | File                                                                           |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Name, slogan, address, phone, e-mails, map point, WhatsApp | `shared/config.js`                                                             |
| All page copy, services, sample projects and notices       | `shared/content.js`                                                            |
| UI labels, page list and menus, Bangla digits/dates        | `shared/i18n.js`                                                               |
| 2027 government holidays (gazette of 5 Nov 2026)           | `shared/holidays.js`                                                           |
| Renderers used by build and browser (escaping lives here)  | `shared/render.js`                                                             |
| Page templates, header/footer, hero scene, admin page      | `frontend/pages/*.js`                                                          |
| Browser code: site, admin, data store, day/night           | `frontend/app/*.js`                                                            |
| Styles                                                     | `frontend/styles/site.css`, `admin.css`                                        |
| Live Q&A chat rules, quick answers, office hours           | `shared/chat.js`                                                               |
| API and its security checks                                | `backend/` (`functions/` only re-exports, Cloudflare routes by its file names) |
| Plain-Bangla map of every file for the owner               | `START-HERE.md`                                                                |
| Logo set and the background sketch (generated)             | `tools/logo.py`, `tools/sketch.py`, `brand/`                                   |
| Bangla fonts and their licences                            | `frontend/fonts/`                                                              |

## Brand rules (the owner approved these - keep them)

- Bangla first: the site opens in Bangla; every visible string has `{ bn, en }`. Numbers and dates show in
  Bangla digits on Bangla pages (`num`, `fmtDate`).
- Slogan: "প্রতিটি ইটে ন্যায্যতা" / "Fairness in every brick". Logo: a balance scale on a bonded brick pillar,
  steel I-beam, one brick on each level pan. Regenerate logo files with `python3 tools/logo.py`, never
  hand-edit the SVGs.
- Colours: bridge teal `#0b5d63` (dominant), brick `#b4472a` (accent), concrete greys. Night colours are
  plain variables in the `:root[data-mode='dark']` block. Filled surfaces with white text use `--solid` /
  `--brick-solid` so contrast holds at night.
- Type: Nikosh for Bangla headings, SolaimanLipi for Bangla text, Arial, Helvetica, then Kalpurush (shipped unmodified, OFL) for English letters.
  Nikosh is CC BY-NC-ND: fine for the demo, but the owner must get permission or switch headings to
  SolaimanLipi before the commercial site goes live (README, "ফন্ট").
- Look: professional and calm, not template-like - square-cut buttons (6px), outline icons, thin rules,
  a faint hand-drawn sketch behind everything. Pictures move (hero, project and service scenes, live
  service icons) but quietly; the owner asked for no pause buttons. Motion rests off screen and stops
  entirely under reduced motion. Day/night changes with a soft circular reveal from the switch.

## Writing rules (the owner asked for these)

- Plain keyboard punctuation only. No long dash (use a full stop, a comma or a plain "-"), no middle dot, no
  ellipsis character, no curly quotes. The browser test fails if any page text contains them.
- Short, concrete sentences in Bangla and English. No inflated words ("world-class", "seamless",
  "cutting-edge") or empty triplets. Before shipping copy, run the ai-pattern-writing-review skill on it.

## Navigation rule

The Back button must step back inside a page before leaving it: filters live in the address
(`?cat=`, `?type=`), the complaint panes in the hash, the phone menu and every admin dialog are history
steps, and each admin section is `#name`. Keep that for anything new.

## Content honesty

The firm is new. Sample projects, equipment counts, team names and jobs carry the "নমুনা" label; licence
numbers say "নম্বর যুক্ত হবে". Never invent project history, licence numbers, clients' logos, testimonials
or certifications - ask the owner for real ones.

## Security rules that must survive every change

- No inline scripts or styles in HTML: the live CSP (`frontend/public/_headers`) is `script-src 'self'`. Put code in
  `frontend/app/` files.
- Everything from data or the admin goes through `esc()`/`textContent`. The e2e test checks that typed
  `<b>` stays text.
- Complaint details are encrypted with `PII_KEY` (AES-GCM) and only the admin API decrypts them. The public
  status check needs the code plus the last 4 phone digits, answers "not found" the same way for both
  mistakes, and is limited to 10 tries per 10 minutes per IP. Never send complainant details to the website.
- A project's budget (contract, spent, received) is admin-only. publicProject() and the content API drop it;
  tests check that no budget figure appears on any public page.
- Admin has one role. No login or role picker on the public site. Live: Cloudflare Access e-mail code in
  front of `/admin` and `/api/admin`, and `backend/lib/access.js` re-checks the token and
  `ADMIN_EMAIL` on every call. Demo: only a SHA-256 of the admin e-mail is shipped.
- Live chat: the visitor's browser holds a random 32-byte key; only its SHA-256 is stored, and send/poll
  answer 404 without it. Starting a chat needs Turnstile, name and mobile; limits are 5 chats an hour per IP
  and 30 messages per chat in 10 minutes. Closed chats (409) take no more messages from either side.
- Live links use clean addresses (`about`, `project?id=p3`): `href()` drops `.html` when `c.mode === 'live'`, and
  `cleanLinks()` in `tools/build.mjs` rewrites the rest. Cloudflare Pages would otherwise redirect every
  `*.html` click. The demo keeps `.html` because it runs from plain files.
- Accessibility bar: no horizontal scroll from 320 px up, links and buttons at least 24 px tall, icon-only
  buttons carry `aria-label`, every page goes h1 then h2 (use `<h2 class="vh">` before a card grid), and
  night-mode text colours come from variables so contrast holds (for example `--ok-ink`).
- Day/night uses its own `data-mode` attribute so a host page's `data-theme` cannot override it.

## Workflow for any change

1. Edit under `frontend/`, `shared/` or `backend/`, never in `dist/` or `dist-demo/`.
2. `npx prettier --write . && npm run lint && npm run typecheck`
3. `npm run test:api` (98 server checks on local D1 and R2), then `npm run test:e2e`, which builds the demo and runs about 147 browser checks (all pages at 390/820/1366 px in
   both languages, links, fonts, menu, ticker, day/night, language, filters, calendar, contact form, every
   admin action, the live chat between a visitor tab and an admin tab). Add a check for every new feature; a feature is not done until its check passes.
4. Look at it: screenshots at phone and laptop width, day and night. When the demo is published as an
   artifact, also check it in the artifact viewer (the host page sets its own theme and blocks outside
   maps, images and fetches).
5. `npm run build` for the live site; republish the demo from `dist-demo/` and send the updated zip
   (without `node_modules`, `dist`, `dist-demo`, `.wrangler`).

## Deploying

Follow `docs/DEPLOY.md` (Bangla, step by step): domain, private GitHub repo, D1 schema and seed, Pages
project, Cloudflare Access with one-time PIN for the admin e-mail, Turnstile, rate-limit rule, and the
pre-launch checklist (replace demo phone/WhatsApp, sample content, map point, font permission).
