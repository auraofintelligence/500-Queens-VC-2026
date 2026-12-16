CREATE TABLE IF NOT EXISTS participants (
 id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, key_hash TEXT NOT NULL, recovery TEXT NOT NULL, interests TEXT NOT NULL,
 contact_email TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS discussions (
 id TEXT PRIMARY KEY, topic TEXT NOT NULL, terms TEXT NOT NULL, members TEXT NOT NULL,
 wording INTEGER NOT NULL DEFAULT 1, revision INTEGER NOT NULL DEFAULT 1,
 answers TEXT NOT NULL DEFAULT '{}', edited_by TEXT NOT NULL, permissions TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 0,
 updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS invitations (
 participant TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
 discussion TEXT NOT NULL REFERENCES discussions(id) ON DELETE CASCADE,
 PRIMARY KEY(participant, discussion)
);
CREATE INDEX IF NOT EXISTS invitations_for_discussion ON invitations(discussion);
CREATE TRIGGER IF NOT EXISTS remove_shared_terms BEFORE DELETE ON participants
BEGIN
 DELETE FROM discussions WHERE id IN (SELECT discussion FROM invitations WHERE participant=OLD.id);
END;

CREATE TABLE IF NOT EXISTS sessions (
 hash TEXT PRIMARY KEY, participant TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_member ON sessions(participant);
CREATE INDEX IF NOT EXISTS sessions_end ON sessions(expires);
CREATE TABLE IF NOT EXISTS work (
 id TEXT PRIMARY KEY, creator TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
 discussion TEXT REFERENCES discussions(id) ON DELETE CASCADE,
 kind TEXT NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL, scheduled TEXT NOT NULL, channel TEXT NOT NULL,
 stage TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS work_member ON work(creator,discussion,updated_at);
CREATE INDEX IF NOT EXISTS work_room ON work(discussion,updated_at);

CREATE TRIGGER IF NOT EXISTS return_group_work BEFORE DELETE ON discussions
BEGIN
 UPDATE work SET discussion=NULL,version=version+1 WHERE discussion=OLD.id;
END;
CREATE TRIGGER IF NOT EXISTS return_closed_work AFTER UPDATE OF answers ON discussions
WHEN EXISTS(SELECT 1 FROM json_each(NEW.answers) WHERE value IN ('withdraw','decline'))
BEGIN
 UPDATE work SET discussion=NULL,version=version+1 WHERE discussion=NEW.id;
END;

-- Owner provisions one expiring invitation through the D1 console. Never store the raw code.
CREATE TABLE IF NOT EXISTS webmaster_setup (
 slot INTEGER PRIMARY KEY CHECK(slot=1),
 invitation_hash TEXT UNIQUE,
 expires INTEGER NOT NULL,
 holder TEXT UNIQUE REFERENCES participants(id) ON DELETE SET NULL,
 accepted_at INTEGER,
 CHECK(invitation_hash IS NULL OR (holder IS NULL AND accepted_at IS NULL))
);
