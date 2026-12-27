// @ts-check
/**
 * Data access for the website and the admin panel.
 *  - live: the Cloudflare Pages Functions API (D1 database, R2 for video files).
 *  - demo: this browser's localStorage, seeded with sample content, so the prototype works with no
 *          server. Nothing in demo mode leaves the visitor's browser.
 */
import { seedNotices, seedProjects, seedClients, seedVideos } from '../../shared/content.js';
import { newTrackingCode, dhakaToday } from '../../shared/forms.js';
import { publicProject, statusFor, pct } from '../../shared/progress.js';

const KEY = 'nb-demo-v1';
const COLS = /** @type {const} */ (['notices', 'projects', 'messages', 'complaints', 'enquiries', 'clients', 'videos', 'chats']);
/** @typedef {typeof COLS[number]} Col */
/** @typedef {Record<Col, any[]>} State */

/** @returns {State} */
function readDemo() {
  /** @type {State} */
  const fresh = {
    notices: structuredClone(seedNotices),
    projects: structuredClone(seedProjects),
    messages: [],
    complaints: [],
    enquiries: [],
    clients: structuredClone(seedClients),
    videos: structuredClone(seedVideos),
    chats: [],
  };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh;
    const s = JSON.parse(raw);
    for (const c of COLS) if (Array.isArray(s[c])) fresh[c] = s[c];
    // A browser that saved the demo before progress tracking existed gets the new sample fields.
    fresh.projects = fresh.projects.map((p) => {
      const seed = seedProjects.find((x) => x.id === p.id);
      return seed && p.updates === undefined ? { ...structuredClone(seed), ...p, updates: structuredClone(seed.updates) } : p;
    });
    return fresh;
  } catch {
    return fresh;
  }
}

function writeDemo(/** @type {State} */ s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

const newId = (/** @type {string} */ p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Today in Dhaka as YYYY-MM-DD. */
export const today = dhakaToday;

/** The parts of the database the public website may see. */
const publicView = (/** @type {State} */ s) => ({
  notices: s.notices,
  projects: s.projects.map(publicProject),
  videos: s.videos.filter((v) => v.published),
  clients: s.clients.filter((c) => c.public).map((c) => ({ id: c.id, name: c.name, type: c.type, since: c.since })),
});

/** Add a dated progress update to a project; its progress and status follow the update. */
export function applyProjectUpdate(/** @type {any} */ p, /** @type {{id: string, date: string, progress: number, note: any}} */ u) {
  const progress = pct(u.progress);
  return { ...p, progress, status: statusFor(p.status, progress), updates: [{ ...u, progress }, ...(p.updates ?? [])] };
}

/** UTC time in the same "YYYY-MM-DD HH:MM:SS" form that D1 uses. */
const sqlNow = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

/** One chat as the admin list shows it (no messages). */
const chatSummary = (/** @type {any} */ c) => {
  const last = c.messages.at(-1);
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    page: c.page,
    lang: c.lang,
    status: c.status,
    unread: c.unread,
    created: c.created,
    last: c.last,
    lastText: last?.text ?? '',
    lastFrom: last?.sender ?? '',
  };
};

const notFound = () => {
  const err = new Error('not found');
  /** @type {any} */ (err).status = 404;
  return err;
};

/** Public status of a complaint: never the complainant's details. */
const publicStatus = (/** @type {any} */ c) => ({
  code: c.code,
  date: c.date,
  status: c.status,
  history: (c.history ?? []).map((/** @type {any} */ h) => ({ date: h.date, status: h.status, note: h.note ?? '' })),
});

/**
 * Apply an admin update to a complaint: a new status or a note for the complainant becomes a line in
 * its history; the staff note stays private. Shared by demo mode and mirrored by the API.
 */
export function applyComplaintUpdate(/** @type {any} */ c, /** @type {{status?: string, note?: string, staffNote?: string}} */ u) {
  const status = u.status ?? c.status;
  const note = (u.note ?? '').trim();
  const out = { ...c, status, staffNote: u.staffNote ?? c.staffNote ?? '', read: true };
  if (status !== c.status || note) out.history = [...(c.history ?? []), { date: today(), status, note, notified: '' }];
  return out;
}

async function api(/** @type {string} */ url, /** @type {RequestInit} */ init = {}) {
  const res = await fetch(url, {
    ...init,
    credentials: 'same-origin',
    headers: {
      accept: 'application/json',
      ...(init.body && typeof init.body === 'string' ? { 'content-type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      msg = (await res.json()).error ?? msg;
    } catch {
      /* body was not JSON */
    }
    const err = new Error(msg);
    /** @type {any} */ (err).status = res.status;
    throw err;
  }
  return res.status === 204 ? null : res.json();
}

/**
 * @param {'live'|'demo'} mode
 * @param {string} root relative path to the site root, e.g. "../"
 */
export function createStore(mode, root) {
  if (mode === 'live') {
    const post = (/** @type {string} */ path, /** @type {any} */ body) => api(`${root}${path}`, { method: 'POST', body: JSON.stringify(body) });
    return {
      mode,
      content: () => api(`${root}api/content`),
      sendMessage: (/** @type {any} */ m) => post('api/contact', m),
      /** @returns {Promise<{code: string}>} */
      sendComplaint: (/** @type {any} */ c) => post('api/complaint', c),
      complaintStatus: (/** @type {string} */ code, /** @type {string} */ last4) => post('api/complaint/status', { code, last4 }),
      sendEnquiry: (/** @type {any} */ e) => post('api/enquiry', e),
      me: () => api(`${root}api/admin/me`),
      list: (/** @type {Col} */ col) => api(`${root}api/admin/${col}`),
      save: (/** @type {Col} */ col, /** @type {any} */ item) =>
        item.id
          ? api(`${root}api/admin/${col}/${encodeURIComponent(item.id)}`, { method: 'PUT', body: JSON.stringify(item) })
          : api(`${root}api/admin/${col}`, { method: 'POST', body: JSON.stringify(item) }),
      remove: (/** @type {Col} */ col, /** @type {string} */ id) => api(`${root}api/admin/${col}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
      updateComplaint: (/** @type {string} */ id, /** @type {any} */ u) =>
        api(`${root}api/admin/complaints/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(u) }),
      markNotified: (/** @type {string} */ id) => api(`${root}api/admin/complaints/${encodeURIComponent(id)}/notified`, { method: 'POST' }),
      chatStart: (/** @type {any} */ c) => post('api/chat/start', c),
      chatSend: (/** @type {string} */ id, /** @type {string} */ key, /** @type {string} */ text) => post('api/chat/send', { id, key, text }),
      chatPoll: (/** @type {string} */ id, /** @type {string} */ key, /** @type {number} */ after) => post('api/chat/poll', { id, key, after }),
      chatThread: (/** @type {string} */ id) => api(`${root}api/admin/chats/${encodeURIComponent(id)}`),
      chatReply: (/** @type {string} */ id, /** @type {string} */ text) =>
        api(`${root}api/admin/chats/${encodeURIComponent(id)}/reply`, { method: 'POST', body: JSON.stringify({ text }) }),
      chatClose: (/** @type {string} */ id) => api(`${root}api/admin/chats/${encodeURIComponent(id)}/close`, { method: 'POST' }),
      addUpdate: (/** @type {string} */ pid, /** @type {any} */ u) =>
        api(`${root}api/admin/projects/${encodeURIComponent(pid)}/updates`, { method: 'POST', body: JSON.stringify(u) }),
      removeUpdate: (/** @type {string} */ pid, /** @type {string} */ uid) =>
        api(`${root}api/admin/projects/${encodeURIComponent(pid)}/updates/${encodeURIComponent(uid)}`, { method: 'DELETE' }),
      /** Upload a video file to R2; returns the stored key. */
      upload: (/** @type {File} */ file) =>
        api(`${root}api/admin/media`, { method: 'POST', body: file, headers: { 'content-type': file.type || 'application/octet-stream' } }),
      reset: async () => {},
    };
  }

  const mutate = (/** @type {(s: State) => any} */ fn) => {
    const s = readDemo();
    const out = fn(s);
    if (!writeDemo(s)) throw new Error('storage');
    return out;
  };
  return {
    mode,
    content: async () => publicView(readDemo()),
    sendMessage: async (/** @type {any} */ m) =>
      mutate((s) => {
        s.messages.unshift({ ...m, id: newId('m'), date: today(), read: false });
        return { ok: true };
      }),
    sendComplaint: async (/** @type {any} */ c) =>
      mutate((s) => {
        const code = newTrackingCode();
        s.complaints.unshift({
          ...c,
          id: newId('k'),
          code,
          date: today(),
          status: 'received',
          read: false,
          staffNote: '',
          history: [{ date: today(), status: 'received', note: '', notified: '' }],
        });
        return { code };
      }),
    complaintStatus: async (/** @type {string} */ code, /** @type {string} */ last4) => {
      const c = readDemo().complaints.find((x) => x.code === code && String(x.phone).endsWith(last4));
      if (!c) {
        const err = new Error('not found');
        /** @type {any} */ (err).status = 404;
        throw err;
      }
      return publicStatus(c);
    },
    sendEnquiry: async (/** @type {any} */ e) =>
      mutate((s) => {
        s.enquiries.unshift({ ...e, id: newId('e'), date: today(), read: false });
        return { ok: true };
      }),
    me: async () => ({ email: 'demo' }),
    list: async (/** @type {Col} */ col) =>
      col === 'chats'
        ? readDemo()
            .chats.map(chatSummary)
            .sort((a, b) => (a.last < b.last ? 1 : -1))
        : readDemo()[col],
    chatStart: async (/** @type {any} */ c) =>
      mutate((s) => {
        const id = newId('c');
        const key = newId('k') + newId('k') + newId('k');
        const now = sqlNow();
        s.chats.unshift({
          id,
          key,
          name: c.name,
          phone: c.phone,
          page: c.page,
          lang: c.lang,
          status: 'open',
          unread: 1,
          created: now,
          last: now,
          messages: [{ seq: 1, sender: 'visitor', text: c.text, at: now }],
        });
        return { id, key };
      }),
    chatSend: async (/** @type {string} */ id, /** @type {string} */ key, /** @type {string} */ text) =>
      mutate((s) => {
        const c = s.chats.find((x) => x.id === id && x.key === key);
        if (!c) throw notFound();
        if (c.status !== 'open') throw Object.assign(new Error('closed'), { status: 409 });
        const seq = (c.messages.at(-1)?.seq ?? 0) + 1;
        c.messages.push({ seq, sender: 'visitor', text, at: sqlNow() });
        c.unread++;
        c.last = sqlNow();
        return { seq };
      }),
    chatPoll: async (/** @type {string} */ id, /** @type {string} */ key, /** @type {number} */ after) => {
      const c = readDemo().chats.find((x) => x.id === id && x.key === key);
      if (!c) throw notFound();
      return { status: c.status, messages: c.messages.filter((/** @type {any} */ m) => m.seq > after) };
    },
    chatThread: async (/** @type {string} */ id) =>
      mutate((s) => {
        const c = s.chats.find((x) => x.id === id);
        if (!c) throw notFound();
        c.unread = 0;
        return { chat: chatSummary(c), messages: c.messages };
      }),
    chatReply: async (/** @type {string} */ id, /** @type {string} */ text) =>
      mutate((s) => {
        const c = s.chats.find((x) => x.id === id);
        if (!c) throw notFound();
        if (c.status !== 'open') throw Object.assign(new Error('closed'), { status: 409 });
        c.messages.push({ seq: (c.messages.at(-1)?.seq ?? 0) + 1, sender: 'admin', text, at: sqlNow() });
        c.unread = 0;
        c.last = sqlNow();
        return { id };
      }),
    chatClose: async (/** @type {string} */ id) =>
      mutate((s) => {
        const c = s.chats.find((x) => x.id === id);
        if (c) {
          c.status = 'closed';
          c.unread = 0;
        }
        return { id };
      }),
    save: async (/** @type {Col} */ col, /** @type {any} */ item) =>
      mutate((s) => {
        const arr = s[col];
        if (item.id) {
          const i = arr.findIndex((x) => x.id === item.id);
          if (i >= 0) arr[i] = { ...arr[i], ...item };
          return { id: item.id };
        }
        const id = newId(col[0]);
        arr.unshift({ ...item, id });
        return { id };
      }),
    remove: async (/** @type {Col} */ col, /** @type {string} */ id) =>
      mutate((s) => {
        s[col] = s[col].filter((x) => x.id !== id);
        return null;
      }),
    updateComplaint: async (/** @type {string} */ id, /** @type {any} */ u) =>
      mutate((s) => {
        const i = s.complaints.findIndex((x) => x.id === id);
        if (i < 0) throw new Error('not found');
        s.complaints[i] = applyComplaintUpdate(s.complaints[i], u);
        return { id };
      }),
    markNotified: async (/** @type {string} */ id) =>
      mutate((s) => {
        const c = s.complaints.find((x) => x.id === id);
        const last = c?.history?.at(-1);
        if (last) last.notified = today();
        return { id };
      }),
    addUpdate: async (/** @type {string} */ pid, /** @type {any} */ u) =>
      mutate((s) => {
        const i = s.projects.findIndex((x) => x.id === pid);
        if (i < 0) throw new Error('not found');
        const id = newId('u');
        s.projects[i] = applyProjectUpdate(s.projects[i], { ...u, id });
        return { id };
      }),
    removeUpdate: async (/** @type {string} */ pid, /** @type {string} */ uid) =>
      mutate((s) => {
        const p = s.projects.find((x) => x.id === pid);
        if (!p) return null;
        p.updates = (p.updates ?? []).filter((/** @type {any} */ u) => u.id !== uid);
        // Progress goes back to the newest update that is left.
        const newest = [...p.updates].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
        if (newest) p.progress = pct(newest.progress);
        return null;
      }),
    upload: async () => {
      throw new Error('ডেমোতে ভিডিও ফাইল আপলোড হয় না। YouTube লিংক দিন।');
    },
    /** Demo only: go back to the sample content. */
    reset: async () => {
      try {
        localStorage.removeItem(KEY);
      } catch {
        /* storage unavailable */
      }
    },
  };
}
