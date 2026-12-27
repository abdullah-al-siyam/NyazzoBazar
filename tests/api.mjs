// Server tests: runs the Pages Functions against local copies of D1 and R2 (wrangler's platform proxy),
// with only the outside Turnstile check stubbed. Run: node tests/api.mjs
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getPlatformProxy } from 'wrangler';

import { onRequestPost as postComplaint } from '../backend/api/complaint.js';
import { onRequestPost as postStatus } from '../backend/api/complaint-status.js';
import { onRequestPost as postEnquiry } from '../backend/api/enquiry.js';
import { onRequestGet as getContent } from '../backend/api/content.js';
import { onRequest as admin } from '../backend/admin/router.js';
import { onRequest as adminGuard } from '../backend/admin/guard.js';
import { onRequestGet as getMedia } from '../backend/api/media-file.js';
import { onRequestPost as chatStart } from '../functions/api/chat/start.js';
import { onRequestPost as chatSend } from '../functions/api/chat/send.js';
import { onRequestPost as chatPoll } from '../functions/api/chat/poll.js';
import { CODE_RE } from '../shared/forms.js';

let pass = 0;
let failCount = 0;
const failed = [];
function ok(cond, name) {
  if (cond) pass++;
  else {
    failCount++;
    failed.push(name);
  }
  console.log(`  ${cond ? '✓' : '✗'} ${name}`);
}

// Turnstile lives on the internet; stand in for it here (valid token "good").
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url).startsWith('https://challenges.cloudflare.com/turnstile/')) {
    const token = init.body.get('response');
    return new Response(JSON.stringify({ success: token === 'good' }), { headers: { 'content-type': 'application/json' } });
  }
  return realFetch(url, init);
};

const dir = await mkdtemp(join(tmpdir(), 'nb-api-'));
const { env: base, dispose } = await getPlatformProxy({ persist: { path: dir } });
const key = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64');
const env = { ...base, PII_KEY: key, IP_SALT: 'test-salt', TURNSTILE_SECRET: 'test', ADMIN_EMAIL: 'nyajjobazaradmin@gmail.com' };

// Fresh schema
const schema = (await readFile(new URL('../backend/database/schema.sql', import.meta.url), 'utf8'))
  .split('\n')
  .map((l) => l.replace(/--.*$/, ''))
  .join('\n')
  .split(';')
  .map((s) => s.trim())
  .filter(Boolean);
for (const s of schema) await env.DB.prepare(s).run();

const ORIGIN = 'https://nyajjobazar.com';
const req = (path, { method = 'POST', body, ip = '10.0.0.1', origin = ORIGIN, headers = {} } = {}) =>
  new Request(`${ORIGIN}${path}`, {
    method,
    headers: {
      ...(origin ? { origin } : {}),
      'cf-connecting-ip': ip,
      ...(body !== undefined && !(body instanceof Uint8Array) ? { 'content-type': 'application/json' } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : body instanceof Uint8Array ? body : JSON.stringify(body),
  });
const jsonOf = async (res) => (res.status === 204 ? null : res.json());
const callAdmin = async (method, parts, body, headers) =>
  admin({ request: req(`/api/admin/${parts.join('/')}`, { method, body, headers }), env, params: { path: parts }, data: { admin: 'x' } });

const complaint = {
  accused: 'করিম মিয়া',
  role: 'সাইট সুপারভাইজার',
  type: 'payment',
  when: '2026-12-20',
  site: 'মানিকগঞ্জ প্রকল্প',
  details: 'তিন সপ্তাহের মজুরি এখনো দেওয়া হয়নি। বারবার চাইলেও বলা হচ্ছে পরে দেবে।',
  name: 'রহিম উদ্দিন',
  phone: '০১৭১২৩৪৫৬৭৮',
  channel: 'whatsapp',
  email: '',
  address: 'গ্রাম কাশিমপুর, ইউনিয়ন বালিয়াটি, সাটুরিয়া, মানিকগঞ্জ',
  truth: true,
  token: 'good',
  lang: 'bn',
};

console.log('Complaint box');
let code = '';
{
  let res = await postComplaint({ request: req('/api/complaint', { body: complaint }), env });
  const out = await jsonOf(res);
  code = out.code;
  ok(res.status === 201 && CODE_RE.test(code), `valid complaint is accepted with a tracking number (${code})`);
  const row = await env.DB.prepare('SELECT * FROM complaints WHERE code=?').bind(code).first();
  const raw = JSON.stringify(row);
  ok(
    row && !['রহিম', '01712345678', 'করিম', 'কাশিমপুর', 'মজুরি'].some((w) => raw.includes(w)),
    'name, phone, accused, address and details are not readable in the database',
  );
  ok(row.pii.startsWith('v1.'), 'personal details are stored encrypted');

  res = await postComplaint({ request: req('/api/complaint', { body: { ...complaint, address: 'ছোট' }, ip: '10.0.0.2' }), env });
  ok(res.status === 422 && (await jsonOf(res)).error === 'address', 'a short address is refused');
  res = await postComplaint({ request: req('/api/complaint', { body: { ...complaint, accused: '' }, ip: '10.0.0.2' }), env });
  ok(res.status === 422 && (await jsonOf(res)).error === 'accused', 'a complaint without the accused name is refused');
  res = await postComplaint({ request: req('/api/complaint', { body: { ...complaint, truth: false }, ip: '10.0.0.2' }), env });
  ok(res.status === 422, 'the truth box must be ticked');
  res = await postComplaint({ request: req('/api/complaint', { body: { ...complaint, token: 'bad' }, ip: '10.0.0.2' }), env });
  ok(res.status === 400, 'a failed Turnstile check is refused');
  res = await postComplaint({ request: req('/api/complaint', { body: complaint, origin: 'https://evil.example' }), env });
  ok(res.status === 403, 'another website cannot post complaints');
  res = await postComplaint({ request: req('/api/complaint', { body: { ...complaint, website: 'spam' }, ip: '10.0.0.3' }), env });
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM complaints').first();
  ok(res.status === 200 && n.n === 1, 'the bot trap gets a fake answer and nothing is saved');
  res = await postComplaint({ request: req('/api/complaint', { body: complaint }), env: { ...env, PII_KEY: '' } });
  ok(res.status === 503, 'without the encryption key nothing is accepted');
  for (let i = 0; i < 2; i++) await postComplaint({ request: req('/api/complaint', { body: complaint, ip: '10.0.0.9' }), env });
  await postComplaint({ request: req('/api/complaint', { body: complaint, ip: '10.0.0.9' }), env });
  res = await postComplaint({ request: req('/api/complaint', { body: complaint, ip: '10.0.0.9' }), env });
  ok(res.status === 429, 'more than 3 complaints an hour from one address are refused');
}

console.log('Complaint status check');
{
  let res = await postStatus({ request: req('/api/complaint/status', { body: { code, last4: '৫৬৭৮' }, ip: '10.1.0.1' }), env });
  const out = await jsonOf(res);
  ok(res.status === 200 && out.status === 'received' && out.history.length === 1, 'code + last 4 digits (Bangla digits too) shows the status');
  ok(Object.keys(out).sort().join() === 'code,date,history,status', 'the status answer has no personal details');
  res = await postStatus({
    request: req('/api/complaint/status', { body: { code: code.toLowerCase().replace('-', ' '), last4: '5678' }, ip: '10.1.0.1' }),
    env,
  });
  ok(res.status === 200, 'the number is accepted in small letters or without the dash');
  res = await postStatus({ request: req('/api/complaint/status', { body: { code, last4: '0000' }, ip: '10.1.0.1' }), env });
  ok(res.status === 404, 'wrong last 4 digits get "not found"');
  res = await postStatus({ request: req('/api/complaint/status', { body: { code: 'NB-23456789', last4: '5678' }, ip: '10.1.0.1' }), env });
  ok(res.status === 404, 'an unknown number gets the same "not found"');
  res = await postStatus({ request: req('/api/complaint/status', { body: { code: 'hello', last4: '5678' }, ip: '10.1.0.1' }), env });
  ok(res.status === 422, 'a malformed number is refused');
  let last;
  for (let i = 0; i < 11; i++) last = await postStatus({ request: req('/api/complaint/status', { body: { code, last4: '1111' }, ip: '10.1.0.2' }), env });
  ok(last.status === 429, 'guessing is stopped after 10 tries in 10 minutes');
}

console.log('Admin: complaints');
{
  let res = await callAdmin('GET', ['complaints']);
  let list = await jsonOf(res);
  const k = list.find((x) => x.code === code);
  ok(k && k.name === 'রহিম উদ্দিন' && k.phone === '01712345678' && k.accused === 'করিম মিয়া', 'admin sees the decrypted details');
  res = await callAdmin('PUT', ['complaints', k.id], {
    status: 'action',
    note: 'সুপারভাইজারকে সতর্ক করা হয়েছে, মজুরি পরিশোধ করা হয়েছে।',
    staffNote: 'হিসাব বিভাগে যাচাই করা হয়েছে',
  });
  ok(res.status === 200, 'admin can update the status');
  list = await jsonOf(await callAdmin('GET', ['complaints']));
  const k2 = list.find((x) => x.code === code);
  ok(
    k2.status === 'action' && k2.history.length === 2 && k2.staffNote === 'হিসাব বিভাগে যাচাই করা হয়েছে' && k2.read,
    'history grows, staff note is kept, complaint marked seen',
  );
  const staffRaw = (await env.DB.prepare('SELECT staff FROM complaints WHERE id=?').bind(k.id).first()).staff;
  ok(staffRaw.startsWith('v1.') && !staffRaw.includes('হিসাব'), 'the staff note is encrypted too');
  const pub = await jsonOf(await postStatus({ request: req('/api/complaint/status', { body: { code, last4: '5678' }, ip: '10.1.0.3' }), env }));
  ok(
    pub.status === 'action' && pub.history[1].note.includes('মজুরি পরিশোধ') && !JSON.stringify(pub).includes('হিসাব বিভাগে'),
    'the complainant sees the note, never the staff note',
  );
  res = await callAdmin('POST', ['complaints', k.id, 'notified']);
  list = await jsonOf(await callAdmin('GET', ['complaints']));
  ok(list.find((x) => x.id === k.id).history.at(-1).notified, 'sending the WhatsApp or SMS update is recorded');
  res = await callAdmin('PUT', ['complaints', k.id], { status: 'nonsense' });
  ok(res.status === 422, 'an unknown status is refused');
  res = await callAdmin('DELETE', ['complaints', 'nope']);
  ok(res.status === 404, 'deleting a missing complaint says "not found"');
}

console.log('Work offers');
{
  const offer = {
    org: 'উপজেলা প্রকৌশলীর কার্যালয়',
    orgType: 'local',
    person: 'মো. হাসান',
    designation: 'উপজেলা প্রকৌশলী',
    phone: '01811223344',
    email: 'ue@example.gov.bd',
    work: 'roads',
    place: 'সাটুরিয়া, মানিকগঞ্জ',
    budget: 'b2',
    start: 'tender',
    tenderRef: 'e-GP 1234567',
    details: '৩ কিমি গ্রামীণ সড়ক কার্পেটিং ও দুটি কালভার্ট।',
    reply: 'call',
    docs: true,
    token: 'good',
  };
  let res = await postEnquiry({ request: req('/api/enquiry', { body: offer, ip: '10.2.0.1' }), env });
  ok(res.status === 201, 'a work offer is accepted');
  res = await postEnquiry({ request: req('/api/enquiry', { body: { ...offer, budget: 'lots' }, ip: '10.2.0.1' }), env });
  ok(res.status === 422, 'an unknown budget value is refused');
  res = await postEnquiry({ request: req('/api/enquiry', { body: { ...offer, phone: '12345' }, ip: '10.2.0.1' }), env });
  ok(res.status === 422 && (await jsonOf(res)).error === 'phone', 'a wrong phone number is refused');
  const list = await jsonOf(await callAdmin('GET', ['enquiries']));
  ok(list.length === 1 && list[0].docs === true && list[0].tenderRef === 'e-GP 1234567', 'admin sees the offer');
  await callAdmin('PUT', ['enquiries', list[0].id], { read: true });
  ok((await jsonOf(await callAdmin('GET', ['enquiries'])))[0].read, 'an offer can be marked read');
  ok((await callAdmin('DELETE', ['enquiries', list[0].id])).status === 204, 'an offer can be deleted');
}

console.log('Clients and videos');
{
  let res = await callAdmin('POST', ['clients'], {
    name: { bn: 'সাটুরিয়া উপজেলা পরিষদ', en: 'Saturia Upazila Parishad' },
    type: 'local',
    since: 2026,
    person: 'নির্বাহী কর্মকর্তা',
    phone: '01911000000',
    note: 'গোপন নোট',
    public: true,
  });
  ok(res.status === 201, 'a client can be added');
  res = await callAdmin('POST', ['clients'], { name: { bn: 'গোপন ক্লায়েন্ট' }, type: 'private', public: false });
  ok(res.status === 201, 'a private client can be added');
  res = await callAdmin('POST', ['clients'], { name: { bn: 'ভুল' }, type: 'private', phone: '999' });
  ok(res.status === 422, 'a client with a wrong phone is refused');
  res = await callAdmin('POST', ['videos'], { title: { bn: 'সড়ক কার্পেটিং' }, date: '2026-12-01', src: 'https://youtu.be/dQw4w9WgXcQ', published: true });
  const vid = await jsonOf(res);
  ok(res.status === 201, 'a YouTube video can be added');
  res = await callAdmin('POST', ['videos'], { title: { bn: 'খারাপ' }, date: '2026-12-01', src: 'https://evil.example/x', published: true });
  ok(res.status === 422, 'a link that is not YouTube is refused');
  await callAdmin('POST', ['videos'], { title: { bn: 'খসড়া' }, date: '2026-12-02', src: 'dQw4w9WgXcQ', published: false });
  const vids = await jsonOf(await callAdmin('GET', ['videos']));
  ok(vids.find((v) => v.id === vid.id).src === 'dQw4w9WgXcQ', 'only the video id is stored');

  const content = await jsonOf(await getContent({ env }));
  ok(content.clients.length === 1 && content.clients[0].name.bn === 'সাটুরিয়া উপজেলা পরিষদ', 'the website gets only clients marked public');
  ok(
    !JSON.stringify(content.clients).includes('01911000000') && !JSON.stringify(content.clients).includes('গোপন'),
    'client phone numbers and notes never reach the website',
  );
  ok(content.videos.length === 1 && content.videos[0].published === undefined, 'the website gets only published videos');
}

console.log('Video files (R2)');
{
  let res = await callAdmin('POST', ['media'], new Uint8Array([1, 2, 3]), { 'content-type': 'text/html' });
  ok(res.status === 415, 'a file that is not MP4 or WebM is refused');
  res = await callAdmin('POST', ['media'], new Uint8Array([1]), { 'content-type': 'video/mp4', 'content-length': String(200 * 1024 * 1024) });
  ok(res.status === 413, 'a file over 95 MB is refused');
  const bytes = new Uint8Array(1000).map((_, i) => i % 256);
  res = await callAdmin('POST', ['media'], bytes, { 'content-type': 'video/mp4', 'content-length': '1000' });
  const up = await jsonOf(res);
  const mkey = up.key;
  if (!mkey) console.log('upload answer', res.status, up);
  ok(res.status === 201 && /^v\/[a-z0-9]{24}\.mp4$/.test(mkey), 'an MP4 file is stored under a random name');
  let g = await getMedia({ request: new Request(`${ORIGIN}/media/${mkey}`), env, params: { key: mkey.split('/') } });
  ok(g.status === 200 && (await g.arrayBuffer()).byteLength === 1000 && g.headers.get('x-content-type-options') === 'nosniff', 'the file is served');
  g = await getMedia({ request: new Request(`${ORIGIN}/media/${mkey}`, { headers: { range: 'bytes=100-199' } }), env, params: { key: mkey.split('/') } });
  const part = new Uint8Array(await g.arrayBuffer());
  ok(
    g.status === 206 && part.length === 100 && part[0] === 100 && g.headers.get('content-range') === 'bytes 100-199/1000',
    'byte ranges work, so the player can seek',
  );
  g = await getMedia({ request: new Request(`${ORIGIN}/media/../secret`), env, params: { key: ['..', 'secret'] } });
  ok(g.status === 404, 'only uploaded video names can be read');
  res = await callAdmin('POST', ['videos'], { title: { bn: 'আপলোড' }, date: '2026-12-03', kind: 'file', src: mkey, published: true });
  const fv = await jsonOf(res);
  ok(res.status === 201, 'a video record can point to the uploaded file');
  await callAdmin('DELETE', ['videos', fv.id]);
  ok((await env.MEDIA.head(mkey)) === null, 'deleting the video also deletes its file');
}

console.log('Project progress');
{
  let res = await callAdmin('POST', ['projects'], {
    title: { bn: 'পরীক্ষা ভবন' },
    category: 'building',
    status: 'planned',
    start: '2026-12-01',
    end: '2027-06-30',
    plan: { bn: 'চারতলা ভবন' },
    milestones: [
      { title: { bn: 'পাইলিং' }, state: 'done' },
      { title: { bn: 'ছাদ' }, state: 'weird' },
      { title: { bn: '' }, state: 'todo' },
    ],
    budget: { contract: 5000000, spent: '1200000', received: -5 },
  });
  const pid = (await jsonOf(res)).id;
  ok(res.status === 201, 'a project with plan, dates, stages and budget can be added');
  res = await callAdmin('POST', ['projects'], { title: { bn: 'ভুল' }, category: 'building', status: 'ongoing', start: '2027-05-01', end: '2027-01-01' });
  ok(res.status === 422, 'a finish date before the start is refused');
  let list = await jsonOf(await callAdmin('GET', ['projects']));
  let p = list.find((x) => x.id === pid);
  ok(p.milestones.length === 2 && p.milestones[1].state === 'todo', 'stages are cleaned: an unknown state becomes "todo", an empty one is dropped');
  ok(p.budget.contract === 5000000 && p.budget.spent === 1200000 && p.budget.received === 0, 'budget numbers are cleaned');

  res = await callAdmin('POST', ['projects', pid, 'updates'], { date: '2026-12-20', progress: 30, note: { bn: 'পাইলিং শেষ' } });
  ok(res.status === 201, 'a progress update can be added');
  res = await callAdmin('POST', ['projects', pid, 'updates'], { date: '2026-12-26', progress: 45, note: { bn: 'ছাদের কাজ চলছে' } });
  const u2 = (await jsonOf(res)).id;
  list = await jsonOf(await callAdmin('GET', ['projects']));
  p = list.find((x) => x.id === pid);
  ok(p.progress === 45 && p.status === 'ongoing' && p.updates.length === 2, 'progress follows the newest update and the project becomes "ongoing"');
  ok(
    (await callAdmin('POST', ['projects', pid, 'updates'], { date: '2026-12-26', progress: 150, note: { bn: 'ভুল' } })).status === 422,
    'progress over 100% is refused',
  );
  ok(
    (await callAdmin('POST', ['projects', pid, 'updates'], { date: '2026-12-26', progress: 50, note: { bn: '' } })).status === 422,
    'an update needs a Bangla note',
  );
  ok(
    (await callAdmin('POST', ['projects', 'nope', 'updates'], { date: '2026-12-26', progress: 50, note: { bn: 'কাজ' } })).status === 404,
    'updates for a missing project are refused',
  );

  const content = await jsonOf(await getContent({ env }));
  const pub = content.projects.find((x) => x.id === pid);
  ok(pub && pub.progress === 45 && pub.updates.length === 2 && pub.plan.bn === 'চারতলা ভবন', 'the website gets progress, plan and updates');
  ok(pub.budget === undefined && !JSON.stringify(content).includes('5000000'), 'the budget never reaches the website');

  ok((await callAdmin('DELETE', ['projects', pid, 'updates', u2])).status === 204, 'an update can be removed');
  p = (await jsonOf(await callAdmin('GET', ['projects']))).find((x) => x.id === pid);
  ok(p.progress === 30 && p.updates.length === 1, 'progress goes back to the newest remaining update');
  await callAdmin('POST', ['projects', pid, 'updates'], { date: '2026-12-27', progress: 100, note: { bn: 'কাজ শেষ' } });
  p = (await jsonOf(await callAdmin('GET', ['projects']))).find((x) => x.id === pid);
  ok(p.status === 'done', 'reaching 100% marks the project as completed');
  await callAdmin('DELETE', ['projects', pid]);
  const left = await env.DB.prepare('SELECT COUNT(*) AS n FROM project_updates WHERE project_id=?').bind(pid).first();
  ok(left.n === 0, 'deleting a project deletes its updates');
}

console.log('Admin routing and guard');
{
  ok((await callAdmin('GET', ['secrets'])).status === 404, 'unknown admin routes are closed');
  ok((await callAdmin('PUT', ['notices', 'n1', 'x'], {})).status === 404, 'extra path parts are refused');
  ok((await callAdmin('DELETE', ['complaints', 'k', 'a', 'b'])).status === 404, 'deeper paths are refused outside project updates');
  const r = await adminGuard({ request: req('/api/admin/complaints', { method: 'GET' }), env, data: {}, next: async () => new Response('open') });
  ok(r.status === 403, 'without a Cloudflare Access sign-in the admin API answers 403');
  const r2 = await adminGuard({
    request: req('/api/admin/complaints', { method: 'GET', headers: { 'cf-access-jwt-assertion': 'a.b.c' } }),
    env: { ...env, ACCESS_TEAM_DOMAIN: 'x.cloudflareaccess.com', ACCESS_AUD: 'aud' },
    data: {},
    next: async () => new Response('open'),
  });
  ok(r2.status === 403, 'a forged sign-in token is refused');
}

console.log('Live questions (chat)');
{
  const start = (body, ip = '10.7.0.1', o = {}) => chatStart({ request: req('/api/chat/start', { body, ip, ...o }), env });
  const send = (body, ip = '10.7.0.1') => chatSend({ request: req('/api/chat/send', { body, ip }), env });
  const poll = (body, ip = '10.7.0.1') => chatPoll({ request: req('/api/chat/poll', { body, ip }), env });
  const good = { name: 'সাবিনা ইয়াসমিন', phone: '০১৭১১২২৩৩৪৪', text: 'রাস্তার কাজে কত দিন লাগবে?', page: 'services.html', lang: 'bn', token: 'good' };

  ok((await start(good, '10.7.0.1', { origin: 'https://evil.example' })).status === 403, 'a chat from another website is refused');
  ok((await start({ ...good, token: 'bad' })).status === 400, 'a chat without the human check is refused');
  ok((await start({ ...good, phone: '123' })).status === 422, 'a chat with a wrong mobile number is refused');
  ok((await start({ ...good, text: '   ' })).status === 422, 'a chat with an empty question is refused');
  const bot = await jsonOf(await start({ ...good, website: 'spam' }));
  ok(bot.id === 'x' && (await env.DB.prepare('SELECT COUNT(*) n FROM chats').first()).n === 0, 'a bot that fills the hidden field is quietly ignored');

  const res = await start(good);
  ok(res.status === 201 || res.status === 200, `a chat starts (${res.status})`);
  const { id, key } = await jsonOf(res);
  ok(/^c/.test(id) && key.length >= 40, 'the visitor gets a chat id and a long private key');
  const row = await env.DB.prepare('SELECT * FROM chats WHERE id=?').bind(id).first();
  ok(row.key_hash !== key && row.key_hash.length === 64, 'only a hash of the key is stored');
  ok(row.phone === '01711223344', 'the mobile number is stored in plain digits');

  ok((await send({ id, key: 'x'.repeat(43), text: 'hello' })).status === 404, 'someone without the key cannot write in the chat');
  ok((await poll({ id, key: 'x'.repeat(43), after: 0 })).status === 404, 'someone without the key cannot read the chat');
  ok((await send({ id, key, text: 'পিচ ঢালাইয়ের কাজ।' })).status < 300, 'the visitor can add a message');
  let p = await jsonOf(await poll({ id, key, after: 0 }));
  ok(p.status === 'open' && p.messages.length === 2 && p.messages.every((m) => m.sender === 'visitor'), 'the visitor reads the chat back');

  let list = await jsonOf(await callAdmin('GET', ['chats']));
  ok(list.length === 1 && list[0].unread === 2 && list[0].lastText === 'পিচ ঢালাইয়ের কাজ।', 'the admin sees the chat with two unread messages');
  ok(!('key_hash' in list[0]) && !('ip_hash' in list[0]), 'the admin list carries no key or IP hash');
  const th = await jsonOf(await callAdmin('GET', ['chats', id]));
  ok(th.messages.length === 2 && th.chat.unread === 0, 'opening the chat marks it read');
  ok((await callAdmin('POST', ['chats', id, 'reply'], { text: '' })).status === 422, 'an empty reply is refused');
  ok((await callAdmin('POST', ['chats', id, 'reply'], { text: 'সাধারণত ৩ থেকে ৬ মাস।' })).status === 201, 'the admin replies');
  const seen = p.messages.at(-1).seq;
  p = await jsonOf(await poll({ id, key, after: seen }));
  ok(p.messages.length === 1 && p.messages[0].sender === 'admin', 'the visitor gets only the new reply');
  list = await jsonOf(await callAdmin('GET', ['chats']));
  ok(list[0].unread === 0 && list[0].lastFrom === 'admin', 'after replying the chat is no longer waiting');

  ok((await callAdmin('POST', ['chats', id, 'close'])).status === 200, 'the admin closes the chat');
  ok((await send({ id, key, text: 'আরেকটা প্রশ্ন' })).status === 409, 'a closed chat takes no more visitor messages');
  ok((await callAdmin('POST', ['chats', id, 'reply'], { text: 'x' })).status === 409, 'a closed chat takes no more replies');
  ok((await jsonOf(await poll({ id, key, after: 0 }))).status === 'closed', 'the visitor learns the chat has ended');

  let last;
  for (let i = 0; i < 6; i++) last = await start(good, '10.7.0.9');
  ok(last.status === 429, 'one address can start only 5 chats an hour');
  const c2 = await jsonOf(await start(good, '10.7.0.10'));
  for (let i = 0; i < 31; i++) last = await send({ ...c2, text: `msg ${i}` }, '10.7.0.10');
  ok(last.status === 429, 'a chat takes at most 30 messages in 10 minutes');

  ok((await callAdmin('DELETE', ['chats', id])).status === 204, 'the admin deletes a chat');
  ok((await env.DB.prepare('SELECT COUNT(*) n FROM chat_messages WHERE chat_id=?').bind(id).first()).n === 0, 'deleting a chat removes its messages too');
  ok((await poll({ id, key, after: 0 })).status === 404, 'a deleted chat is gone for the visitor too');
}

await dispose();
await rm(dir, { recursive: true, force: true });
console.log(`\n${pass} passed, ${failCount} failed`);
if (failCount) {
  console.log(`FAILED: ${failed.join(' | ')}`);
  process.exit(1);
}
