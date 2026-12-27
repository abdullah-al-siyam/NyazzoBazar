-- D1 (SQLite) schema for the Nyajjo Bazar website.
CREATE TABLE IF NOT EXISTS notices (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,                 -- YYYY-MM-DD
  category TEXT NOT NULL,             -- general | tender | job | supply
  ticker INTEGER NOT NULL DEFAULT 0,  -- 1 = show in the scrolling ticker
  highlight INTEGER NOT NULL DEFAULT 0,
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  body_bn TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS notices_date ON notices (date DESC);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  status TEXT NOT NULL,               -- ongoing | done | planned
  year INTEGER,
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  client_bn TEXT NOT NULL DEFAULT '',
  client_en TEXT NOT NULL DEFAULT '',
  location_bn TEXT NOT NULL DEFAULT '',
  location_en TEXT NOT NULL DEFAULT '',
  value_bn TEXT NOT NULL DEFAULT '',
  value_en TEXT NOT NULL DEFAULT '',
  tender_bn TEXT NOT NULL DEFAULT '',
  tender_en TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL DEFAULT '',
  end_date TEXT NOT NULL DEFAULT '',
  plan_bn TEXT NOT NULL DEFAULT '',
  plan_en TEXT NOT NULL DEFAULT '',
  progress INTEGER NOT NULL DEFAULT 0,  -- 0 to 100, follows the latest update
  milestones TEXT NOT NULL DEFAULT '[]',-- [{title: {bn, en}, state: todo|doing|done}]
  budget TEXT NOT NULL DEFAULT '{}',    -- private: {contract, spent, received} in taka, admin only
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  name TEXT NOT NULL,
  org TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  lang TEXT NOT NULL DEFAULT 'bn',
  read INTEGER NOT NULL DEFAULT 0,
  ip_hash TEXT NOT NULL DEFAULT '',   -- salted hash only, never the raw IP
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS messages_ip ON messages (ip_hash, created_at);

-- Complaint box. Personal details and the complaint text are encrypted (AES-GCM, PII_KEY secret)
-- inside `pii`; staff notes inside `staff`. Only the tracking code, dates, type and status are plain.
CREATE TABLE IF NOT EXISTS complaints (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,          -- NB-XXXXXXXX, random
  date TEXT NOT NULL,
  type TEXT NOT NULL,
  channel TEXT NOT NULL,              -- whatsapp | sms
  status TEXT NOT NULL DEFAULT 'received',
  check_hash TEXT NOT NULL,           -- hash of code + last 4 phone digits, for the public status check
  pii TEXT NOT NULL,                  -- encrypted JSON
  staff TEXT NOT NULL DEFAULT '',     -- encrypted staff note
  history TEXT NOT NULL DEFAULT '[]', -- public updates: [{date, status, note, notified}]
  read INTEGER NOT NULL DEFAULT 0,
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS complaints_created ON complaints (created_at DESC);

-- Work offers from people who want to hire the firm.
CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  org TEXT NOT NULL,
  org_type TEXT NOT NULL,
  person TEXT NOT NULL,
  designation TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  work TEXT NOT NULL,
  place TEXT NOT NULL,
  budget TEXT NOT NULL,
  start TEXT NOT NULL,
  tender_ref TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL,
  reply TEXT NOT NULL,
  docs INTEGER NOT NULL DEFAULT 0,
  lang TEXT NOT NULL DEFAULT 'bn',
  read INTEGER NOT NULL DEFAULT 0,
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Client register (private). `public` = 1 shows only the name on the Clients page.
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL,
  since INTEGER,
  person TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  public INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Work videos: a YouTube id, or a file kept in the R2 bucket (key).
CREATE TABLE IF NOT EXISTS videos (
  id TEXT PRIMARY KEY,
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  project TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL,                 -- youtube | file
  src TEXT NOT NULL,
  date TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Rate limits for public forms (salted IP hash only).
CREATE TABLE IF NOT EXISTS hits (
  who TEXT NOT NULL,
  kind TEXT NOT NULL,
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS hits_who ON hits (who, kind, at);

-- Dated progress updates shown on each project's page.
CREATE TABLE IF NOT EXISTS project_updates (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  date TEXT NOT NULL,
  progress INTEGER NOT NULL,
  note_bn TEXT NOT NULL,
  note_en TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS project_updates_project ON project_updates (project_id, date DESC);

-- Live Q&A chat. The visitor's browser holds a random key; only its hash is stored here.
CREATE TABLE IF NOT EXISTS chats (
  id TEXT PRIMARY KEY,
  key_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  page TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL DEFAULT 'bn',
  status TEXT NOT NULL DEFAULT 'open',   -- open | closed
  unread_admin INTEGER NOT NULL DEFAULT 0,
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS chats_last ON chats (last_at DESC);

CREATE TABLE IF NOT EXISTS chat_messages (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, -- order of messages; the browser asks for "everything after seq"
  chat_id TEXT NOT NULL,
  sender TEXT NOT NULL,                  -- visitor | admin
  text TEXT NOT NULL,
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS chat_messages_chat ON chat_messages (chat_id, seq);
