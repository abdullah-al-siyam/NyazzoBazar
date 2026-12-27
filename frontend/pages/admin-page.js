// @ts-check
import { logoImg, icon } from '../../shared/icons.js';

/**
 * Admin page. Not linked from the website and marked noindex.
 * Live: Cloudflare Access stands in front of /admin and /api/admin - only the admin e-mail
 *       receives a one-time code, so this page never loads for anyone else.
 * Demo: the same steps are imitated in the browser (no e-mail is sent).
 */
export function adminPage(/** @type {'live'|'demo'} */ mode, /** @type {string} */ emailHash) {
  const nav = [
    ['dash', 'globe', 'ড্যাশবোর্ড'],
    ['notices', 'bell', 'বিজ্ঞপ্তি'],
    ['projects', 'building', 'প্রকল্প'],
    ['videos', 'play', 'কাজের ভিডিও'],
    ['clients', 'users', 'ক্লায়েন্ট'],
    ['chats', 'ask', 'লাইভ প্রশ্ন'],
    ['complaints', 'shield', 'অভিযোগ'],
    ['enquiries', 'briefcase', 'কাজের প্রস্তাব'],
    ['messages', 'mail', 'বার্তা'],
  ];
  return `<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>অ্যাডমিন প্যানেল | ন্যায্য বাজার</title>
<meta name="claude:search" content="Private admin panel for the Nyajjo Bazar Limited website, in Bangla. The admin signs in with an e-mail code, then edits notices, projects, work videos and the client register, handles complaints with status updates sent to the complainant by WhatsApp or SMS, and reads work offers and contact messages.">
<meta name="robots" content="noindex, nofollow">
<meta name="nb-mode" content="${mode}">
<meta name="nb-root" content="../">
<meta name="nb-h" content="${mode === 'demo' ? emailHash : ''}">
<link rel="icon" href="../assets/img/favicon.svg" type="image/svg+xml">
<script src="../assets/app/theme.js"></script>
<link rel="stylesheet" href="../assets/css/site.css">
<link rel="stylesheet" href="../assets/css/admin.css">
<script type="module" src="../assets/app/admin.js"></script>
</head>
<body class="adm">
<div class="aura" aria-hidden="true"></div>

<main class="login" id="login" ${mode === 'live' ? 'hidden' : ''}>
  <div class="lcard">
    <div class="lbrand">${logoImg('../')}<div><b>ন্যায্য বাজার</b><span>অ্যাডমিন প্রবেশ</span></div></div>
    <form id="step1" novalidate>
      <h1>অ্যাডমিন ইমেইল দিন</h1>
      <p>শুধু অনুমোদিত অ্যাডমিন ইমেইলে একটি ৬ সংখ্যার কোড যাবে। অন্য কোনো ইমেইলে প্রবেশ করা যাবে না।</p>
      <div class="field"><label for="a-email">ইমেইল</label><input id="a-email" type="email" autocomplete="username" inputmode="email" required></div>
      <p class="ferr" id="a-email-e" hidden></p>
      <button class="btn" type="submit">কোড পাঠান</button>
    </form>
    <form id="step2" novalidate hidden>
      <h1>কোড লিখুন</h1>
      <p id="a-sent"></p>
      <div class="field"><label for="a-code">৬ সংখ্যার কোড</label><input id="a-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></div>
      <p class="ferr" id="a-code-e" hidden></p>
      <div class="ctas"><button class="btn" type="submit">প্রবেশ করুন</button><button class="btn ghost" type="button" id="a-back">ইমেইল বদলান</button></div>
      ${mode === 'demo' ? '<p class="demo-note">ডেমো মোড: আসলে কোনো ইমেইল যায় না। পরীক্ষার কোড <b>246810</b>। আসল সাইটে কোডটি Cloudflare Access অ্যাডমিনের Gmail-এ পাঠাবে।</p>' : ''}
    </form>
    <a class="back-site" href="../index.html">ওয়েবসাইটে ফিরে যান</a>
  </div>
</main>

<div class="app" id="app" hidden>
  <aside class="side">
    <div class="sbrand">${logoImg('../')}<div><b>ন্যায্য বাজার</b><span>অ্যাডমিন প্যানেল</span></div></div>
    <nav class="snav" aria-label="অ্যাডমিন মেনু">
      ${nav.map(([id, ic, label], i) => `<button type="button" data-view="${id}" ${i === 0 ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span><em data-count="${id}"></em></button>`).join('')}
    </nav>
    <div class="sfoot">
      <p class="who" id="who"></p>
      <a class="sbtn" href="../index.html" target="_blank" rel="noopener">${icon('external')}<span>ওয়েবসাইট দেখুন</span></a>
      <button class="sbtn" type="button" id="mode" data-dark="রাতের মোড চালু করুন" data-light="দিনের মোড চালু করুন">${icon('moon')}<span>দিন / রাত</span></button>
      <button class="sbtn" type="button" id="logout">${icon('close')}<span>লগ আউট</span></button>
    </div>
  </aside>
  <main class="amain" id="amain" tabindex="-1">
    ${mode === 'demo' ? '<p class="demo-bar">ডেমো মোড। পরিবর্তনগুলো শুধু এই ব্রাউজারে সংরক্ষিত হয়, আর এই ব্রাউজারেই ওয়েবসাইটে সাথে সাথে দেখা যায়। <button type="button" id="reset">নমুনা তথ্যে ফিরে যান</button></p>' : ''}
    <section data-panel="dash">
      <h1>ড্যাশবোর্ড</h1>
      <ul class="kpis" id="kpis"></ul>
      <div class="quick">
        <button class="btn" type="button" data-new="notices">${icon('bell')}নতুন বিজ্ঞপ্তি</button>
        <button class="btn ghost" type="button" data-new="projects">${icon('building')}নতুন প্রকল্প</button>
        <button class="btn ghost" type="button" data-new="videos">${icon('play')}নতুন ভিডিও</button>
        <button class="btn ghost" type="button" data-new="clients">${icon('users')}নতুন ক্লায়েন্ট</button>
      </div>
      <h2>উত্তরের অপেক্ষায় প্রশ্ন</h2>
      <div id="dash-chats"></div>
      <h2>নতুন অভিযোগ</h2>
      <div id="dash-cmps"></div>
      <h2>নতুন কাজের প্রস্তাব</h2>
      <div id="dash-enqs"></div>
      <h2>সাম্প্রতিক বার্তা</h2>
      <div id="dash-msgs"></div>
    </section>
    <section data-panel="notices" hidden>
      <div class="phd"><h1>বিজ্ঞপ্তি</h1><button class="btn" type="button" data-new="notices">${icon('bell')}নতুন বিজ্ঞপ্তি</button></div>
      <p class="hint">"টিকারে" চালু করলে বিজ্ঞপ্তিটি ওয়েবসাইটের উপরের চলমান লাইনে দেখাবে। "হাইলাইট" চালু করলে হোম পেজের হাইলাইটস অংশে দেখাবে (সর্বশেষ ৩টি)।</p>
      <div class="tablewrap"><table class="atable"><thead><tr><th>তারিখ</th><th>শিরোনাম</th><th>বিভাগ</th><th>টিকারে</th><th>হাইলাইট</th><th><span class="vh">কাজ</span></th></tr></thead><tbody id="t-notices"></tbody></table></div>
    </section>
    <section data-panel="projects" hidden>
      <div class="phd"><h1>প্রকল্প</h1><button class="btn" type="button" data-new="projects">${icon('building')}নতুন প্রকল্প</button></div>
      <p class="hint">প্রতিদিনের কাজের খবর দিতে প্রকল্পের পাশের "অগ্রগতি" বাটনে চাপুন। আপডেট সাথে সাথে ওয়েবসাইটে প্রকল্পের পেজে আর হোম পেজের "চলমান কাজ" অংশে দেখায়। বাজেটের হিসাব শুধু এখানে থাকে, ওয়েবসাইটে কখনো দেখায় না।</p>
      <div class="tablewrap"><table class="atable"><thead><tr><th>প্রকল্প</th><th>বিভাগ</th><th>অবস্থা</th><th>অগ্রগতি</th><th>স্থান</th><th><span class="vh">কাজ</span></th></tr></thead><tbody id="t-projects"></tbody></table></div>
    </section>
    <section data-panel="videos" hidden>
      <div class="phd"><h1>কাজের ভিডিও</h1><button class="btn" type="button" data-new="videos">${icon('play')}নতুন ভিডিও</button></div>
      <p class="hint">YouTube লিংক দিন${mode === 'live' ? ', অথবা MP4 বা WebM ফাইল আপলোড করুন (সর্বোচ্চ ৯৫ এমবি)' : ''}। "ওয়েবসাইটে" চালু থাকলে ভিডিওটি "কাজের ভিডিও" পেজে আর প্রকল্পের কার্ডে দেখাবে।</p>
      <div class="tablewrap"><table class="atable"><thead><tr><th>শিরোনাম</th><th>প্রকল্প</th><th>উৎস</th><th>তারিখ</th><th>ওয়েবসাইটে</th><th><span class="vh">কাজ</span></th></tr></thead><tbody id="t-videos"></tbody></table></div>
    </section>
    <section data-panel="clients" hidden>
      <div class="phd"><h1>ক্লায়েন্ট</h1><button class="btn" type="button" data-new="clients">${icon('users')}নতুন ক্লায়েন্ট</button></div>
      <p class="hint">ক্লায়েন্টের সব তথ্য গোপন থাকে। "ওয়েবসাইটে" চালু করলে শুধু নাম, ধরন আর সাল ক্লায়েন্ট পেজে দেখাবে।</p>
      <div class="tablewrap"><table class="atable"><thead><tr><th>নাম</th><th>ধরন</th><th>যোগাযোগ</th><th>সাল</th><th>ওয়েবসাইটে</th><th><span class="vh">কাজ</span></th></tr></thead><tbody id="t-clients"></tbody></table></div>
    </section>
    <section data-panel="chats" hidden>
      <div class="phd"><h1>লাইভ প্রশ্ন</h1></div>
      <p class="hint">ওয়েবসাইটের "প্রশ্ন করুন" বাটন থেকে আসা প্রশ্ন। উত্তর লিখলে প্রশ্নকারী সাথে সাথে তার স্ক্রিনে দেখেন। কাজ শেষ হলে "চ্যাট শেষ করুন" চাপুন। কেউ অভিযোগ লিখলে তাকে অভিযোগ বাক্সে পাঠান, এখানে নয়।</p>
      <div class="chatadm">
        <div class="clist" id="clist"></div>
        <div class="cthread" id="cthread" hidden>
          <div class="cth-head">
            <button type="button" class="ib cth-back" id="cth-back" aria-label="তালিকায় ফিরুন">${icon('chevron')}</button>
            <div class="cth-who"><b id="cth-name"></b><span id="cth-meta"></span></div>
            <div class="cth-acts" id="cth-acts"></div>
          </div>
          <div class="cth-body" id="cth-body" aria-live="polite"></div>
          <form class="cth-form" id="cth-form" novalidate>
            <label class="vh" for="cth-text">উত্তর</label>
            <textarea id="cth-text" rows="2" maxlength="1000" placeholder="উত্তর লিখুন, Enter চাপলে যাবে"></textarea>
            <button class="btn" type="submit">${icon('send')}<span>পাঠান</span></button>
          </form>
          <p class="cth-closed" id="cth-closed" hidden>এই চ্যাট শেষ করা হয়েছে। প্রশ্নকারী চাইলে নতুন চ্যাট শুরু করতে পারবেন।</p>
        </div>
      </div>
    </section>
    <section data-panel="complaints" hidden>
      <div class="phd"><h1>অভিযোগ</h1></div>
      <p class="hint">অভিযোগকারীর পরিচয় সম্পূর্ণ গোপন। যার বিরুদ্ধে অভিযোগ, তাকে বা অন্য কাউকে অভিযোগকারীর নাম, নম্বর বা ঠিকানা জানাবেন না। অবস্থা বদলালে "হোয়াটসঅ্যাপে জানান" বা "এসএমএস পাঠান" চেপে অভিযোগকারীকে জানান।</p>
      <div class="chips" role="group" aria-label="অবস্থা অনুযায়ী দেখুন" id="cfilter"></div>
      <div id="cmps"></div>
    </section>
    <section data-panel="enquiries" hidden>
      <div class="phd"><h1>কাজের প্রস্তাব</h1></div>
      <div id="enqs"></div>
    </section>
    <section data-panel="messages" hidden>
      <div class="phd"><h1>বার্তা</h1></div>
      <div id="msgs"></div>
    </section>
  </main>
</div>

<dialog id="editor" class="dlg" aria-labelledby="ed-title">
  <form id="edform" method="dialog" novalidate>
    <div class="dhead"><h2 id="ed-title"></h2><button type="button" class="x" data-close aria-label="বন্ধ করুন">${icon('close')}</button></div>
    <div class="dbody" id="ed-fields"></div>
    <div class="dfoot"><button class="btn ghost" type="button" data-close>বাতিল</button><button class="btn" type="submit">সংরক্ষণ করুন</button></div>
  </form>
</dialog>

<dialog id="confirm" class="dlg small" aria-labelledby="cf-title">
  <form method="dialog">
    <div class="dbody"><h2 id="cf-title">মুছে ফেলবেন?</h2><p id="cf-text"></p></div>
    <div class="dfoot"><button class="btn ghost" value="no">না, রাখুন</button><button class="btn danger" value="yes" id="cf-yes">হ্যাঁ, মুছুন</button></div>
  </form>
</dialog>

<dialog id="cdlg" class="dlg wide" aria-labelledby="cd-title">
  <div class="dhead"><h2 id="cd-title"></h2><button type="button" class="x" data-close aria-label="বন্ধ করুন">${icon('close')}</button></div>
  <div class="dbody">
    <div id="cd-info"></div>
    <form id="cdform" novalidate>
      <h3>অবস্থা হালনাগাদ</h3>
      <div class="field"><label for="cd-status">অবস্থা</label><select id="cd-status"></select></div>
      <div class="field"><label for="cd-note">অভিযোগকারীর জন্য বার্তা <span class="opt">অভিযোগকারী এটি দেখবেন</span></label><textarea id="cd-note" rows="3" maxlength="300"></textarea></div>
      <div class="field"><label for="cd-staff">নিজস্ব নোট <span class="opt">শুধু অ্যাডমিন দেখবেন</span></label><textarea id="cd-staff" rows="3" maxlength="1000"></textarea></div>
      <div class="dfoot in"><button class="btn danger ghost" type="button" id="cd-del">অভিযোগ মুছুন</button><span class="sp"></span><button class="btn" type="submit">সংরক্ষণ করুন</button></div>
    </form>
    <section class="notify" id="cd-notify" hidden>
      <h3>অভিযোগকারীকে জানান</h3>
      <p class="hint">বাটনে চাপলে আপনার ফোনের হোয়াটসঅ্যাপ বা মেসেজ অ্যাপে নিচের বার্তাটি লেখা অবস্থায় খুলবে। পাঠান চাপলেই চলে যাবে।</p>
      <textarea id="cd-msg" rows="4" readonly></textarea>
      <div class="ctas"><a class="btn" id="cd-wa" target="_blank" rel="noopener noreferrer">${icon('chat')}হোয়াটসঅ্যাপে জানান</a><a class="btn ghost" id="cd-sms">${icon('phone')}এসএমএস পাঠান</a></div>
      <p class="sent" id="cd-sent" hidden></p>
    </section>
  </div>
</dialog>

<dialog id="pdlg" class="dlg wide" aria-labelledby="pd-title">
  <div class="dhead"><h2 id="pd-title"></h2><button type="button" class="x" data-close aria-label="বন্ধ করুন">${icon('close')}</button></div>
  <div class="dbody">
    <div class="pd-now" id="pd-now"></div>
    <form id="pdform" class="pd-form" novalidate>
      <h3>আজকের অগ্রগতি যোগ করুন</h3>
      <div class="pd-row">
        <div class="field"><label for="pu-date">তারিখ</label><input id="pu-date" type="date" required></div>
        <div class="field"><label for="pu-pct">মোট কাজ কত শতাংশ শেষ</label><div class="pctin"><input id="pu-range" type="range" min="0" max="100" step="1" aria-label="শতাংশ স্লাইডার"><input id="pu-pct" type="number" min="0" max="100" inputmode="numeric" required><span>%</span></div></div>
      </div>
      <div class="field"><label for="pu-bn">কী কাজ হয়েছে (বাংলা)</label><textarea id="pu-bn" rows="3" maxlength="500" required placeholder="যেমন: দোতলার ছাদ ঢালাই শেষ, কিউরিং চলছে।"></textarea><p class="ferr" id="pu-bn-e" hidden></p></div>
      <div class="field"><label for="pu-en">English <span class="opt">ঐচ্ছিক</span></label><textarea id="pu-en" rows="2" maxlength="500"></textarea></div>
      <div class="dfoot in"><span class="sp"></span><button class="btn" type="submit">আপডেট যোগ করুন</button></div>
    </form>
    <h3>অগ্রগতির খবর</h3>
    <ol class="timeline" id="pd-log"></ol>
    <h3>কাজের ধাপ</h3>
    <ul class="mslist" id="pd-ms"></ul>
    <div class="msadd"><input id="ms-new" maxlength="120" placeholder="নতুন ধাপের নাম, যেমন: ছাদ ঢালাই" aria-label="নতুন ধাপের নাম"><button class="btn sm ghost" type="button" id="ms-add">${icon('check')}ধাপ যোগ করুন</button></div>
    <h3>${icon('shield')}বাজেটের হিসাব <span class="lock">গোপন, শুধু অ্যাডমিন</span></h3>
    <div class="pd-row three">
      <div class="field"><label for="bd-contract">চুক্তিমূল্য (টাকা)</label><input id="bd-contract" type="number" min="0" inputmode="numeric"></div>
      <div class="field"><label for="bd-spent">এখন পর্যন্ত খরচ (টাকা)</label><input id="bd-spent" type="number" min="0" inputmode="numeric"></div>
      <div class="field"><label for="bd-received">বিল বাবদ পাওয়া গেছে (টাকা)</label><input id="bd-received" type="number" min="0" inputmode="numeric"></div>
    </div>
    <div class="bsum" id="bd-sum"></div>
    <div class="dfoot in"><span class="sp"></span><button class="btn" type="button" id="pd-save">ধাপ ও বাজেট সংরক্ষণ করুন</button></div>
  </div>
</dialog>

<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
</body>
</html>
`;
}
