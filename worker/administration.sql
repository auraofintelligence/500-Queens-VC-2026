CREATE TABLE IF NOT EXISTS admin_consent (
 holder TEXT PRIMARY KEY REFERENCES participants(id) ON DELETE CASCADE,
 accepted_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS access_pause (
 participant TEXT PRIMARY KEY REFERENCES participants(id) ON DELETE CASCADE,
 started INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS help_requests (
 id TEXT PRIMARY KEY, author TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
 subject TEXT NOT NULL, message TEXT NOT NULL, response TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'Open', revision INTEGER NOT NULL DEFAULT 1,
 updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS help_by_author ON help_requests(author,updated);
CREATE INDEX IF NOT EXISTS help_by_status ON help_requests(status,updated);
CREATE TABLE IF NOT EXISTS site_notice (
 slot INTEGER PRIMARY KEY CHECK(slot=1), revision INTEGER NOT NULL DEFAULT 0,
 draft_title TEXT NOT NULL DEFAULT '', draft_body TEXT NOT NULL DEFAULT '',
 live_title TEXT NOT NULL DEFAULT '', live_body TEXT NOT NULL DEFAULT ''
);
INSERT OR IGNORE INTO site_notice(slot) VALUES (1);
CREATE TABLE IF NOT EXISTS admin_log (
 seq INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT REFERENCES participants(id) ON DELETE SET NULL,
 event TEXT NOT NULL, subject TEXT NOT NULL, reason TEXT NOT NULL, recorded INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_invites (
 id TEXT PRIMARY KEY, issuer TEXT NOT NULL REFERENCES admin_consent(holder) ON DELETE CASCADE,
 label TEXT NOT NULL, topic TEXT NOT NULL, terms TEXT NOT NULL, permission TEXT NOT NULL,
 code_hash TEXT UNIQUE, expires INTEGER NOT NULL, updated INTEGER NOT NULL,
 revision INTEGER NOT NULL DEFAULT 1, cancelled INTEGER, opened INTEGER,
 discussion TEXT REFERENCES discussions(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS tour_copy (
 page TEXT PRIMARY KEY, revision INTEGER NOT NULL DEFAULT 0,
 draft_title TEXT NOT NULL DEFAULT '', draft_body TEXT NOT NULL DEFAULT '',
 live_title TEXT NOT NULL DEFAULT '', live_body TEXT NOT NULL DEFAULT ''
);
