import { DatabaseSync } from 'node:sqlite';

/* Sessions, sign-ups and form submissions stored in a local SQLite file, for `node server.mjs`. Same methods as lib/database.js. */
export function createSqliteStore(file) {
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, type TEXT NOT NULL, title TEXT NOT NULL, date TEXT NOT NULL,
    start_time TEXT NOT NULL, end_time TEXT, online INTEGER NOT NULL DEFAULT 0,
    place TEXT NOT NULL DEFAULT '', street TEXT NOT NULL DEFAULT '', town TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '', created_by TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE INDEX IF NOT EXISTS sessions_date ON sessions (date);
    CREATE TABLE IF NOT EXISTS signups (
    id TEXT PRIMARY KEY, session_id TEXT, session_title TEXT NOT NULL DEFAULT '', session_date TEXT, session_start TEXT,
    name TEXT NOT NULL, email TEXT NOT NULL, grade TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    DROP INDEX IF EXISTS signups_once;
    CREATE UNIQUE INDEX IF NOT EXISTS signups_once_per_name ON signups (COALESCE(session_id, 'notify'), lower(email), lower(name));
    CREATE TABLE IF NOT EXISTS form_submissions (
    id TEXT PRIMARY KEY, form TEXT NOT NULL, fields TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY, kind TEXT NOT NULL, data TEXT NOT NULL, created_by TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS images (
    id TEXT PRIMARY KEY, type TEXT NOT NULL, data TEXT NOT NULL, bytes INTEGER NOT NULL, created_by TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);`);
  /* columns added after the first version: added to an older local database, once */
  for (const column of ['under_13 INTEGER NOT NULL DEFAULT 0', 'permission INTEGER NOT NULL DEFAULT 0']) {
    try { db.exec(`ALTER TABLE signups ADD COLUMN ${column}`); } catch { /* already there */ }
  }
  const columns = 'id, type, title, date, start_time AS start, end_time AS "end", online, place, street, town, description';
  const upcoming = db.prepare(`SELECT ${columns} FROM sessions WHERE date >= date('now', '-1 day') ORDER BY date, start_time LIMIT 200`);
  const recent = db.prepare(`SELECT ${columns}, created_by, created_at FROM sessions WHERE date >= date('now', '-30 day') ORDER BY date, start_time LIMIT 500`);
  const insert = db.prepare(`INSERT OR IGNORE INTO sessions
    (id, type, title, date, start_time, end_time, online, place, street, town, description, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const remove = db.prepare('DELETE FROM sessions WHERE id = ?');
  const openSession = db.prepare(`SELECT id, title, date, start_time AS start FROM sessions WHERE id = ? AND date >= date('now', '-1 day')`);
  const insertSignup = db.prepare(`INSERT OR IGNORE INTO signups
    (id, session_id, session_title, session_date, session_start, name, email, grade, note, under_13, permission) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const listSignups = db.prepare(`SELECT id, session_id, session_title, session_date, session_start, name, email, grade, note, under_13, permission, created_at
    FROM signups ORDER BY created_at DESC, rowid DESC LIMIT 2000`);
  const removeSignup = db.prepare('DELETE FROM signups WHERE id = ?');
  const insertForm = db.prepare('INSERT OR IGNORE INTO form_submissions (id, form, fields) VALUES (?, ?, ?)');
  const listForms = db.prepare('SELECT id, form, fields, created_at FROM form_submissions ORDER BY created_at DESC, rowid DESC LIMIT 2000');
  const removeForm = db.prepare('DELETE FROM form_submissions WHERE id = ?');
  const savePost = db.prepare(`INSERT INTO posts (id, kind, data, created_by) VALUES (?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET kind = excluded.kind, data = excluded.data, updated_at = CURRENT_TIMESTAMP`);
  const removePost = db.prepare('DELETE FROM posts WHERE id = ?');
  const insertImage = db.prepare('INSERT INTO images (id, type, data, bytes, created_by) VALUES (?, ?, ?, ?, ?)');
  const getImage = db.prepare('SELECT type, data FROM images WHERE id = ?');
  /* deletes in one transaction; returns how many were still there */
  const removeAll = (statement, ids) => {
    let removed = 0;
    db.exec('BEGIN');
    try {
      for (const id of ids) removed += statement.run(id).changes;
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
    return removed;
  };
  const tidy = row => ({ ...row, end: row.end || null, online: Boolean(row.online) });
  return {
    async upcoming() { return upcoming.all().map(tidy); },
    async recent() { return recent.all().map(tidy); },
    async add(s) {
      const result = insert.run(s.id, s.type, s.title, s.date, s.start, s.end, s.online ? 1 : 0, s.place, s.street, s.town, s.description, s.createdBy);
      return result.changes ? 'added' : 'exists';
    },
    async remove(ids) { return removeAll(remove, ids); },
    async session(id) { const row = openSession.get(id); return row ? { ...row } : null; },
    async addSignup(s) {
      const result = insertSignup.run(s.id, s.session, s.sessionTitle, s.sessionDate, s.sessionStart, s.name, s.email, s.grade, s.note, s.under13 ? 1 : 0, s.permission ? 1 : 0);
      return result.changes ? 'added' : 'exists';
    },
    /* created_at as an ISO time, like Neon's */
    async signups() { return listSignups.all().map(row => ({ ...row, under_13: Boolean(row.under_13), permission: Boolean(row.permission), created_at: row.created_at.replace(' ', 'T') + 'Z' })); },
    async removeSignups(ids) { return removeAll(removeSignup, ids); },
    async addFormSubmission(f) { insertForm.run(f.id, f.form, JSON.stringify(f.fields)); },
    async formSubmissions() {
      return listForms.all().map(row => ({ ...row, fields: JSON.parse(row.fields), created_at: row.created_at.replace(' ', 'T') + 'Z' }));
    },
    async removeFormSubmissions(ids) { return removeAll(removeForm, ids); },
    async posts(kinds) {
      const marks = kinds.map(() => '?').join(', ');
      return db.prepare(`SELECT id, kind, data, created_by, created_at FROM posts WHERE kind IN (${marks})
        ORDER BY json_extract(data, '$.date') DESC, created_at DESC, rowid DESC LIMIT 500`).all(...kinds)
        .map(row => ({ ...row, data: JSON.parse(row.data), created_at: row.created_at.replace(' ', 'T') + 'Z' }));
    },
    async savePost(p) { savePost.run(p.id, p.kind, JSON.stringify(p.data), p.createdBy); },
    async removePosts(ids) { return removeAll(removePost, ids); },
    async saveImage(i) { insertImage.run(i.id, i.type, i.data, i.bytes, i.createdBy); },
    async image(id) { return getImage.get(id) || null; },
    close() { db.close(); }
  };
}
