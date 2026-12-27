// @ts-check
/** Pages that take something in from visitors: the complaint box and the work offer, plus work videos. */
import { site, turnstileSiteKey } from '../../shared/config.js';
import { complaintFields, enquiryFields } from '../../shared/forms.js';
import { services } from '../../shared/content.js';
import { icon } from '../../shared/icons.js';
import { videoCard } from '../../shared/render.js';
import { esc, telHref, phoneText, pageHead } from './layout.js';

/** @typedef {import('./layout.js').Ctx} Ctx */
/** @typedef {import('../../shared/forms.js').Field} Field */

const L = (/** @type {Ctx} */ c, /** @type {string} */ bn, /** @type {string} */ en) => (c.lang === 'bn' ? bn : en);

/**
 * Form fields from a shared definition. Ids are `${prefix}-${key}`; each field has an error line
 * the browser fills in (forms-ui.js), tied to the input with aria-describedby.
 * @param {Ctx} c @param {Field[]} fields @param {string} prefix
 */
export function renderFields(c, fields, prefix) {
  return fields
    .map((f) => {
      const id = `${prefix}-${f.k}`;
      const lab = esc(f.label[c.lang]);
      const opt = f.req ? '' : ` <span class="opt">${L(c, 'ঐচ্ছিক', 'optional')}</span>`;
      const hint = f.hint ? `<small class="fhint" id="${id}-h">${esc(f.hint[c.lang])}</small>` : '';
      const desc = `aria-describedby="${f.hint ? `${id}-h ` : ''}${id}-e"`;
      const err = `<p class="ferr" id="${id}-e" hidden></p>`;
      const cls = `field${f.wide ? ' wide' : ''}`;
      const common = `id="${id}" name="${f.k}" ${desc}${f.req ? ' required' : ''}${f.auto ? ` autocomplete="${f.auto}"` : ''}`;
      if (f.type === 'check')
        return `<div class="${cls}"><label class="chk" for="${id}"><input type="checkbox" ${common}><span>${lab}</span></label>${err}</div>`;
      if (f.type === 'radio')
        return `<fieldset class="${cls} radios" id="${id}" ${desc}><legend>${lab}</legend>${hint}<div>${(f.options ?? [])
          .map(
            ([v, t], i) =>
              `<label class="rad"><input type="radio" name="${f.k}" value="${v}"${i === 0 ? ' checked' : ''}><span>${esc(t[c.lang])}</span></label>`,
          )
          .join('')}</div>${err}</fieldset>`;
      let input;
      if (f.type === 'select')
        input = `<select ${common}><option value="">${L(c, 'বেছে নিন', 'Choose')}</option>${(f.options ?? [])
          .map(([v, t]) => `<option value="${v}">${esc(t[c.lang])}</option>`)
          .join('')}</select>`;
      else if (f.type === 'textarea') input = `<textarea ${common} rows="${f.rows ?? 4}" maxlength="${f.max ?? 2000}"></textarea>`;
      else if (f.type === 'date') input = `<input type="date" ${common}>`;
      else
        input = `<input type="${f.type === 'tel' ? 'tel' : f.type === 'email' ? 'email' : 'text'}" ${common}${f.type === 'tel' ? ' inputmode="tel" maxlength="16"' : ` maxlength="${f.max ?? 200}"`}>`;
      return `<div class="${cls}"><label for="${id}">${lab}${opt}</label>${input}${hint}${err}</div>`;
    })
    .join('');
}

/** Honeypot, Turnstile on the live site, submit button and the status line. */
const formEnd = (/** @type {Ctx} */ c, /** @type {string} */ label) =>
  `<input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
${c.mode === 'live' ? `<div class="cf-turnstile" data-sitekey="${turnstileSiteKey}" data-language="${c.lang}"></div>` : ''}
<div class="fsend"><button class="btn" type="submit">${label}</button></div>
<p class="fstatus" role="status" aria-live="polite"></p>`;

/* ---------------- Complaint box ---------------- */

/** @returns {{title: string, desc: string, body: string}} */
export function complaint(/** @type {Ctx} */ c) {
  const pick = (/** @type {string[]} */ keys) => complaintFields.filter((f) => keys.includes(f.k));
  const about = pick(['accused', 'role', 'type', 'when', 'site', 'details']);
  const you = pick(['name', 'phone', 'channel', 'email', 'address']);
  const truth = pick(['truth']);
  const mailBody = L(
    c,
    [
      'যার বিরুদ্ধে অভিযোগ, তার নাম:',
      'তার পদ বা কাজ:',
      'অভিযোগের ধরন:',
      'ঘটনার তারিখ ও স্থান:',
      'কী ঘটেছে:',
      '',
      'আপনার পুরো নাম:',
      'আপনার পূর্ণ ঠিকানা:',
      'আপনার মোবাইল নম্বর:',
      'আপডেট কীভাবে পেতে চান (হোয়াটসঅ্যাপ বা এসএমএস):',
    ].join('\n'),
    [
      'Name of the person:',
      'Their position or job:',
      'Type of complaint:',
      'Date and place:',
      'What happened:',
      '',
      'Your full name:',
      'Your full address:',
      'Your mobile number:',
      'Updates by (WhatsApp or SMS):',
    ].join('\n'),
  );
  const mailto = `mailto:${site.email}?subject=${encodeURIComponent(L(c, 'অভিযোগ', 'Complaint'))}&body=${encodeURIComponent(mailBody)}`;
  const steps = [
    L(c, 'পাঠানোর সাথে সাথে একটি অভিযোগ নম্বর পাবেন।', 'You get a complaint number as soon as you send it.'),
    L(c, '৩ কর্মদিবসের মধ্যে তদন্ত শুরু হয়।', 'An investigation starts within 3 working days.'),
    L(c, 'ব্যবস্থা নেওয়ার পর আপনার হোয়াটসঅ্যাপ বা এসএমএসে জানানো হয়।', 'Once action is taken, we tell you on WhatsApp or by SMS.'),
    L(c, 'অভিযোগ নম্বর দিয়ে এই পেজে যেকোনো সময় অবস্থা দেখতে পারবেন।', 'You can check progress on this page at any time with your number.'),
  ];
  const body = `${pageHead(
    L(c, 'অভিযোগ বাক্স', 'Complaint box'),
    L(
      c,
      'আমাদের কোনো কর্মী, কর্মকর্তা বা কাজ নিয়ে অভিযোগ থাকলে এখানে জানান। আপনার পরিচয় গোপন থাকবে।',
      'Tell us about a problem with any of our staff, officers or work. Your identity stays private.',
    ),
  )}
<section class="band"><div class="wrap">
  <nav class="seg" aria-label="${L(c, 'অভিযোগ বাক্স', 'Complaint box')}">
    <a href="#new" data-tab="new" aria-current="page">${icon('doc')}${L(c, 'অভিযোগ জমা দিন', 'Make a complaint')}</a>
    <a href="#track" data-tab="track">${icon('search')}${L(c, 'অভিযোগের অবস্থা দেখুন', 'Check a complaint')}</a>
  </nav>

  <div class="tabpane" id="pane-new" data-pane="new">
    <div class="formgrid">
      <div>
        <form class="cform xform" id="kform" novalidate>
          <fieldset class="fgroup"><legend>${L(c, 'অভিযোগের বিষয়', 'About the complaint')}</legend><div class="fgrid">${renderFields(c, about, 'k')}</div></fieldset>
          <fieldset class="fgroup"><legend>${L(c, 'আপনার তথ্য', 'About you')} <span class="lock">${icon('shield')}${L(c, 'গোপন থাকবে', 'kept private')}</span></legend><div class="fgrid">${renderFields(c, you, 'k')}</div></fieldset>
          <div class="fgrid">${renderFields(c, truth, 'k')}</div>
          ${formEnd(c, L(c, 'অভিযোগ জমা দিন', 'Send complaint'))}
        </form>
        <div class="done" id="kdone" hidden tabindex="-1">
          <h2>${icon('check')}${L(c, 'আপনার অভিযোগ জমা হয়েছে', 'Your complaint has been received')}</h2>
          <p>${L(c, 'আপনার অভিযোগ নম্বর', 'Your complaint number')}</p>
          <p class="code"><b data-code></b><button class="btn sm ghost" type="button" data-copy>${L(c, 'কপি করুন', 'Copy')}</button></p>
          <p>${L(c, 'নম্বরটি লিখে রাখুন। অবস্থা দেখতে এই নম্বর আর আপনার মোবাইল নম্বরের শেষ ৪টি সংখ্যা লাগবে।', 'Write this number down. To check progress you need it and the last 4 digits of your mobile number.')}</p>
          ${c.mode === 'demo' ? `<p class="demo-note">${L(c, 'ডেমো: অভিযোগটি এই ব্রাউজারে রাখা হয়েছে এবং অ্যাডমিন প্যানেলের "অভিযোগ" অংশে দেখা যাবে।', 'Demo: the complaint is kept in this browser and shows in the admin panel under Complaints.')}</p>` : ''}
          <div class="ctas"><a class="btn" href="#track" data-track-new>${L(c, 'অবস্থা দেখুন', 'Check progress')}</a><button class="btn ghost" type="button" data-again>${L(c, 'আরেকটি অভিযোগ করুন', 'Make another complaint')}</button></div>
        </div>
      </div>
      <aside class="side-notes">
        <section class="note-box safe">
          <h2>${icon('shield')}${L(c, 'আপনার গোপনীয়তা', 'Your privacy')}</h2>
          <p>${L(c, 'আপনার নাম, ঠিকানা, মোবাইল নম্বর ও অভিযোগের বিবরণ গোপন রাখা হবে।', 'Your name, address, mobile number and the complaint itself are kept private.')}</p>
          <p>${L(c, 'যার বিরুদ্ধে অভিযোগ, তিনি বা প্রতিষ্ঠানের অন্য কেউ আপনার পরিচয় জানবেন না। শুধু অভিযোগ দেখার দায়িত্বে থাকা কর্মকর্তা তথ্যগুলো দেখতে পারেন।', 'The person you name, and anyone else at the firm, will not learn who you are. Only the officer who handles complaints can see your details.')}</p>
          <p>${L(c, 'আপনার তথ্য কোথাও প্রকাশ করা হবে না, কারও কাছে দেওয়াও হবে না। কেবল আদালত বা আইন প্রয়োগকারী সংস্থা আইন অনুযায়ী চাইলে তা দিতে আমরা বাধ্য।', 'Your details are never published or passed on. The only exception is a court or law enforcement agency asking under the law.')}</p>
          <p>${L(c, 'আপনার তথ্য সার্ভারে এনক্রিপ্ট করে রাখা হয়।', 'Your details are stored encrypted on our server.')}</p>
        </section>
        <section class="note-box">
          <h2>${icon('check')}${L(c, 'যা অবশ্যই দিতে হবে', 'What you must give')}</h2>
          <ul class="checks">${[
            L(c, 'যার বিরুদ্ধে অভিযোগ, তার নাম', 'The name of the person'),
            L(c, 'আপনার পুরো নাম ও পূর্ণ ঠিকানা', 'Your full name and full address'),
            L(c, 'আপনার মোবাইল নম্বর', 'Your mobile number'),
            L(c, 'কী ঘটেছে তার বিবরণ', 'What happened'),
          ]
            .map((x) => `<li>${icon('check')}${x}</li>`)
            .join('')}</ul>
        </section>
        <section class="note-box">
          <h2>${icon('clock')}${L(c, 'এরপর কী হবে', 'What happens next')}</h2>
          <ol class="nsteps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>
        </section>
        <section class="note-box">
          <h2>${icon('mail')}${L(c, 'ইমেইলে অভিযোগ', 'Complain by e-mail')}</h2>
          <p>${L(c, `ফর্ম পূরণ করতে না চাইলে সরাসরি ${site.email} ঠিকানায় ইমেইল করুন। নিচের বাটনে চাপলে দরকারি ঘরগুলোসহ ইমেইল খুলবে।`, `If you prefer, e-mail ${site.email} directly. The button opens an e-mail with the questions already in it.`)}</p>
          <a class="btn ghost" href="${esc(mailto)}">${icon('mail')}${L(c, 'ইমেইলে অভিযোগ পাঠান', 'E-mail a complaint')}</a>
        </section>
      </aside>
    </div>
  </div>

  <div class="tabpane" id="pane-track" data-pane="track" hidden>
    <div class="formgrid">
      <div>
        <form class="cform track" id="tform" novalidate>
          <h2>${L(c, 'অভিযোগের অবস্থা দেখুন', 'Check a complaint')}</h2>
          <p>${L(c, 'অভিযোগ জমা দেওয়ার পর যে নম্বর পেয়েছিলেন, সেটি আর আপনার মোবাইল নম্বরের শেষ ৪টি সংখ্যা লিখুন।', 'Enter the number you got when you sent the complaint and the last 4 digits of your mobile number.')}</p>
          <div class="fgrid">
            <div class="field"><label for="t-code">${L(c, 'অভিযোগ নম্বর', 'Complaint number')}</label><input id="t-code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="NB-XXXXXXXX" maxlength="14" required aria-describedby="t-code-e"><p class="ferr" id="t-code-e" hidden></p></div>
            <div class="field"><label for="t-last4">${L(c, 'মোবাইল নম্বরের শেষ ৪টি সংখ্যা', 'Last 4 digits of your mobile')}</label><input id="t-last4" name="last4" inputmode="numeric" autocomplete="off" maxlength="4" required aria-describedby="t-last4-e"><p class="ferr" id="t-last4-e" hidden></p></div>
          </div>
          <div class="fsend"><button class="btn" type="submit">${icon('search')}${L(c, 'অবস্থা দেখুন', 'Check')}</button></div>
          <p class="fstatus" role="status" aria-live="polite"></p>
        </form>
        <div class="tresult" id="tresult" hidden tabindex="-1"></div>
      </div>
      <aside class="side-notes">
        <section class="note-box safe">
          <h2>${icon('shield')}${L(c, 'এখানে কী দেখা যায়', 'What this shows')}</h2>
          <p>${L(c, 'শুধু অভিযোগের অবস্থা আর আমাদের পাঠানো আপডেট দেখা যায়। আপনার নাম, ঠিকানা বা অভিযোগের বিবরণ এখানে কখনো দেখানো হয় না।', 'Only the status and our updates. Your name, address and the complaint text are never shown here.')}</p>
        </section>
      </aside>
    </div>
  </div>
</div></section>`;
  return {
    title: L(c, 'অভিযোগ বাক্স', 'Complaint box'),
    desc: L(
      c,
      'ন্যায্য বাজার লিমিটেডের কোনো কর্মী বা কাজ নিয়ে গোপনে অভিযোগ করুন এবং অভিযোগের অবস্থা দেখুন।',
      'Make a private complaint about Nyajjo Bazar Limited staff or work, and check its progress.',
    ),
    body,
  };
}

/* ---------------- Work offer ---------------- */

/** The three fastest ways to reach us about a job. Used on the work offer page and the home page. */
export function quickHire(/** @type {Ctx} */ c) {
  const wa = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(L(c, 'আমি একটি কাজের বিষয়ে কথা বলতে চাই।', 'I would like to talk about a job.'))}`;
  const mail = `mailto:${site.email}?subject=${encodeURIComponent(L(c, 'কাজের প্রস্তাব', 'Work offer'))}`;
  return `<ul class="quick3">
  <li><a href="${telHref}">${icon('phone')}<b>${L(c, 'এখনই ফোন করুন', 'Call now')}</b><span>${phoneText(c.lang)}</span></a></li>
  <li><a href="${esc(wa)}" target="_blank" rel="noopener noreferrer">${icon('chat')}<b>${L(c, 'হোয়াটসঅ্যাপে লিখুন', 'Message on WhatsApp')}</b><span>${L(c, 'ছবি বা নকশাও পাঠাতে পারবেন', 'You can send photos or drawings too')}</span></a></li>
  <li><a href="${esc(mail)}">${icon('mail')}<b>${L(c, 'দরপত্র ইমেইল করুন', 'E-mail the tender')}</b><span>${site.email}</span></a></li>
</ul>`;
}

/** @returns {{title: string, desc: string, body: string}} */
export function hire(/** @type {Ctx} */ c) {
  const papers = [
    L(c, 'প্রতিষ্ঠানের প্রোফাইল', 'Company profile'),
    L(c, 'হালনাগাদ ট্রেড লাইসেন্স', 'Current trade licence'),
    L(c, 'টিআইএন ও আয়কর রিটার্নের প্রমাণ', 'TIN and tax return receipt'),
    L(c, 'ভ্যাট নিবন্ধন (বিআইএন)', 'VAT registration (BIN)'),
    L(c, 'ঠিকাদার এনলিস্টমেন্ট সনদ', 'Contractor enlistment certificate'),
    L(c, 'ব্যাংক সলভেন্সি সনদ', 'Bank solvency certificate'),
    L(c, 'কাজের অভিজ্ঞতার সনদ', 'Work experience certificates'),
  ];
  const body = `${pageHead(
    L(c, 'কাজ দিন', 'Hire us'),
    L(
      c,
      'সরকারি বা বেসরকারি কাজের জন্য প্রথম শ্রেণীর ঠিকাদার খুঁজছেন? নিচের যেকোনো উপায়ে এখনই যোগাযোগ করুন।',
      'Looking for a first-class contractor for public or private work? Reach us right away in any of these ways.',
    ),
  )}
<section class="band"><div class="wrap">
  ${quickHire(c)}
  <div class="formgrid">
    <div>
      <form class="cform xform" id="eform" novalidate>
        <h2>${L(c, 'কাজের প্রস্তাব পাঠান', 'Send a work offer')}</h2>
        <p>${L(c, 'কাজের মূল তথ্য দিন। একজন প্রকৌশলী দেখে আপনার পছন্দের উপায়ে যোগাযোগ করবেন।', 'Give the main facts. An engineer will look at it and contact you the way you choose.')}</p>
        <div class="fgrid">${renderFields(c, enquiryFields, 'e')}</div>
        ${formEnd(c, L(c, 'প্রস্তাব পাঠান', 'Send offer'))}
      </form>
      <div class="done" id="edone" hidden tabindex="-1">
        <h2>${icon('check')}${L(c, 'ধন্যবাদ, আপনার প্রস্তাব পৌঁছেছে', 'Thank you, your offer has arrived')}</h2>
        <p>${L(c, 'অফিস সময়ে সাধারণত ২ ঘণ্টার মধ্যে যোগাযোগ করা হয়। অফিস সময়ের পরে এলে পরের কর্মদিবসে।', 'In office hours we usually reply within 2 hours. Outside office hours, on the next working day.')}</p>
        ${c.mode === 'demo' ? `<p class="demo-note">${L(c, 'ডেমো: প্রস্তাবটি এই ব্রাউজারে রাখা হয়েছে এবং অ্যাডমিন প্যানেলের "কাজের প্রস্তাব" অংশে দেখা যাবে।', 'Demo: the offer is kept in this browser and shows in the admin panel under Work offers.')}</p>` : ''}
        <div class="ctas"><button class="btn ghost" type="button" data-again>${L(c, 'আরেকটি প্রস্তাব পাঠান', 'Send another offer')}</button></div>
      </div>
    </div>
    <aside class="side-notes">
      <section class="note-box">
        <h2>${icon('hammer')}${L(c, 'আমরা যে কাজ করি', 'Work we take on')}</h2>
        <ul class="checks">${services.map((s) => `<li>${icon('check')}${esc(s.title[c.lang])}</li>`).join('')}</ul>
      </section>
      <section class="note-box">
        <h2>${icon('doc')}${L(c, 'যেসব কাগজপত্র দিতে পারি', 'Papers we can provide')}</h2>
        <p>${L(c, 'ক্রয়কারী প্রতিষ্ঠান সাধারণত যা যাচাই করে, তা চাইলে ইমেইলে পাঠাই। মূল কপি অফিসে দেখা যাবে।', 'What procuring entities usually check, sent by e-mail on request. Originals can be seen at the office.')}</p>
        <ul class="checks">${papers.map((x) => `<li>${icon('check')}${x}</li>`).join('')}</ul>
      </section>
      <section class="note-box">
        <h2>${icon('clock')}${L(c, 'উত্তর কখন পাবেন', 'When we reply')}</h2>
        <p>${esc(site.hours[c.lang])}</p>
        <p>${L(c, 'জরুরি হলে সরাসরি ফোন করুন।', 'If it is urgent, please call.')}</p>
      </section>
    </aside>
  </div>
</div></section>`;
  return {
    title: L(c, 'কাজ দিন', 'Hire us'),
    desc: L(
      c,
      'প্রথম শ্রেণীর ঠিকাদার প্রয়োজন? ন্যায্য বাজার লিমিটেডকে কাজের প্রস্তাব বা দরপত্র পাঠান।',
      'Need a first-class contractor? Send Nyajjo Bazar Limited a work offer or tender.',
    ),
    body,
  };
}

/* ---------------- Work videos ---------------- */

/** @returns {{title: string, desc: string, body: string}} */
export function videos(/** @type {Ctx} */ c, /** @type {{videos: any[], projects: any[]}} */ d) {
  const list = d.videos.filter((v) => v.published !== false);
  const body = `${pageHead(L(c, 'কাজের ভিডিও', 'Work videos'), L(c, 'আমাদের চলমান ও শেষ হওয়া কাজ, সাইট থেকে তোলা ভিডিওতে।', 'Our ongoing and finished work, filmed on site.'))}
<section class="band"><div class="wrap">
  <div class="vgrid" data-videos>${list.map((v) => videoCard(c, v, d.projects)).join('')}</div>
  <p class="empty" data-empty ${list.length ? 'hidden' : ''}>${L(c, 'শিগগিরই আমাদের কাজের ভিডিও এখানে যুক্ত হবে।', 'Videos of our work will appear here soon.')}</p>
</div></section>`;
  return {
    title: L(c, 'কাজের ভিডিও', 'Work videos'),
    desc: L(c, 'ন্যায্য বাজার লিমিটেডের প্রকল্পের ভিডিও।', 'Videos of Nyajjo Bazar Limited projects.'),
    body,
  };
}

/* ---------------- One project (filled in by the browser from live data) ---------------- */

/** @returns {{title: string, desc: string, body: string}} */
export function project(/** @type {Ctx} */ c) {
  const projects = c.lang === 'bn' ? 'প্রকল্প' : 'Projects';
  const body = `<section class="band pd"><div class="wrap" data-project-page>
  <p class="empty">${L(c, 'প্রকল্পের তথ্য আসছে।', 'Loading the project.')}</p>
  <noscript><p><a href="projects.html">${projects}</a></p></noscript>
</div></section>`;
  return {
    title: L(c, 'প্রকল্পের বিবরণ ও অগ্রগতি', 'Project details and progress'),
    desc: L(
      c,
      'ন্যায্য বাজার লিমিটেডের প্রকল্পের পরিকল্পনা, কাজের ধাপ ও নিয়মিত অগ্রগতি।',
      'Plan, stages and regular progress updates of a Nyajjo Bazar Limited project.',
    ),
    body,
  };
}
