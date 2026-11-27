import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { EVENTS, MAILS, MEMBERS, PODCASTS, PPTS, PRAYERS, SONGS, TESTIMONIES } from '../data'
import { generateQrToken, hashPassword } from './crypto'

const globalForDb = globalThis as unknown as { __remdaDb?: DatabaseSync }

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      avatar INTEGER NOT NULL DEFAULT 0,
      bday TEXT NOT NULL DEFAULT '01-01',
      bio TEXT NOT NULL DEFAULT '',
      streak INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attendance_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      qr_token TEXT NOT NULL,
      pin TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_by TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS attendance_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL REFERENCES attendance_sessions(id) ON DELETE CASCADE,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      checked_in_at TEXT NOT NULL,
      UNIQUE(session_id, member_id)
    );

    CREATE TABLE IF NOT EXISTS prayers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      anon INTEGER NOT NULL DEFAULT 0,
      cat TEXT NOT NULL,
      text TEXT NOT NULL,
      time_label TEXT NOT NULL,
      base_prays INTEGER NOT NULL DEFAULT 0,
      answered INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS prayer_prays (
      prayer_id INTEGER NOT NULL REFERENCES prayers(id) ON DELETE CASCADE,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      PRIMARY KEY (prayer_id, member_id)
    );

    CREATE TABLE IF NOT EXISTS prayer_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      prayer_id INTEGER NOT NULL REFERENCES prayers(id) ON DELETE CASCADE,
      author_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS prayer_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      prayer_id INTEGER NOT NULL REFERENCES prayers(id) ON DELETE CASCADE,
      at_label TEXT NOT NULL,
      text TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS prayer_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      prayer_id INTEGER NOT NULL REFERENCES prayers(id) ON DELETE CASCADE,
      reporter_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS songs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      artist TEXT NOT NULL,
      type TEXT NOT NULL,
      key_sig TEXT NOT NULL,
      lyrics TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      by_name TEXT NOT NULL,
      date_label TEXT NOT NULL DEFAULT '',
      yt TEXT NOT NULL DEFAULT '',
      slides_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      date_label TEXT NOT NULL,
      time_label TEXT NOT NULL,
      place TEXT NOT NULL,
      upcoming INTEGER NOT NULL,
      desc TEXT NOT NULL,
      base_going INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS event_rsvps (
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      PRIMARY KEY (event_id, member_id)
    );

    CREATE TABLE IF NOT EXISTS mails (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_id TEXT NOT NULL,
      from_name TEXT NOT NULL,
      to_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      opened INTEGER NOT NULL DEFAULT 0,
      thanked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS game_scores (
      member_id TEXT PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
      trivia INTEGER NOT NULL DEFAULT 0,
      scramble INTEGER NOT NULL DEFAULT 0,
      guess INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS bookmarks (
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      verse_idx INTEGER NOT NULL,
      PRIMARY KEY (member_id, verse_idx)
    );
  `)
}

function seedIfEmpty(db: DatabaseSync) {
  const row = db.prepare('SELECT COUNT(*) AS c FROM members').get() as { c: number }
  if (row.c > 0) return

  const now = new Date().toISOString()
  const defaultHash = hashPassword('remda123')

  const insertMember = db.prepare(`
    INSERT INTO members (id, name, email, password_hash, role, avatar, bday, bio, streak, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  for (const m of MEMBERS) {
    const emailSlug = m.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')
    const bio = m.id === 'me' ? 'Remaja Daniel sejak 2025. Suka gitar dan kopi susu.' : ''
    const streak = m.id === 'me' ? 3 : m.role === 'newcomer' ? 0 : 4
    insertMember.run(m.id, m.name, `${emailSlug}@remda.local`, defaultHash, m.role, m.avatar, m.bday, bio, streak, now)
  }

  // Initial active attendance session valid for 7 days for demo convenience
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  const sessRes = db.prepare(`
    INSERT INTO attendance_sessions (title, qr_token, pin, expires_at, created_by, active)
    VALUES (?, ?, ?, ?, ?, 1)
  `).run('Ibadah Remda Minggu', generateQrToken(), '2026', expiresAt, 'm9')
  const sessionId = Number(sessRes.lastInsertRowid)

  const insertLog = db.prepare('INSERT INTO attendance_logs (session_id, member_id, checked_in_at) VALUES (?, ?, ?)')
  for (const mid of ['m2', 'm3', 'm4', 'm5', 'm6', 'm8', 'm9']) {
    insertLog.run(sessionId, mid, now)
  }

  const insertPrayer = db.prepare(`
    INSERT INTO prayers (id, author_id, anon, cat, text, time_label, base_prays, answered, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const insertComment = db.prepare(`
    INSERT INTO prayer_comments (prayer_id, author_id, author_name, text, created_at)
    VALUES (?, ?, ?, ?, ?)
  `)
  const insertUpdate = db.prepare(`
    INSERT INTO prayer_updates (prayer_id, at_label, text)
    VALUES (?, ?, ?)
  `)

  for (const p of PRAYERS) {
    const authorId = p.authorId === 'x' ? 'm10' : p.authorId
    const createdAt = new Date(Date.now() - p.hoursAgo * 60 * 60 * 1000).toISOString()
    insertPrayer.run(p.id, authorId, p.anon ? 1 : 0, p.cat, p.text, '', p.prays, p.answered ? 1 : 0, createdAt)
    for (const c of p.comments) {
      const commentAuthor = MEMBERS.find((m) => m.name === c.author)?.id ?? 'm4'
      insertComment.run(p.id, commentAuthor, c.author, c.text, now)
    }
    for (const u of p.updates) {
      insertUpdate.run(p.id, u.at, u.text)
    }
  }

  const insertSong = db.prepare('INSERT INTO songs (id, title, artist, type, key_sig, lyrics) VALUES (?, ?, ?, ?, ?, ?)')
  for (const s of SONGS) {
    insertSong.run(s.id, s.title, s.artist, s.type, s.key, s.lyrics)
  }

  const insertMedia = db.prepare('INSERT INTO media_items (kind, title, by_name, date_label, yt, slides_json) VALUES (?, ?, ?, ?, ?, ?)')
  for (const p of PPTS) {
    insertMedia.run('ppt', p.title, p.speaker, p.date, '', JSON.stringify(p.slides))
  }
  for (const v of PODCASTS) {
    insertMedia.run('pod', v.title, v.by, '', v.yt, '[]')
  }
  for (const v of TESTIMONIES) {
    insertMedia.run('vid', v.title, v.by, '', v.yt, '[]')
  }

  const insertEvent = db.prepare(`
    INSERT INTO events (id, title, date_label, time_label, place, upcoming, desc, base_going)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)
  for (const e of EVENTS) {
    insertEvent.run(e.id, e.title, e.date, e.time, e.place, e.upcoming ? 1 : 0, e.desc, e.going)
  }

  const insertMail = db.prepare(`
    INSERT INTO mails (from_id, from_name, to_id, text, opened, thanked, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)
  for (const mail of MAILS) {
    const fromId = MEMBERS.find((m) => m.name === mail.from)?.id ?? 'm4'
    insertMail.run(fromId, mail.from, 'me', mail.text, mail.opened ? 1 : 0, mail.thanked ? 1 : 0, now)
  }

  db.prepare('INSERT INTO bookmarks (member_id, verse_idx) VALUES (?, ?)').run('me', 2)
  db.prepare('INSERT INTO game_scores (member_id, trivia, scramble, guess) VALUES (?, 0, 0, 0)').run('me')
}

export function getDb(): DatabaseSync {
  if (!globalForDb.__remdaDb) {
    const dbPath = process.env.REMDA_DB_PATH || path.join(process.cwd(), 'data', 'remda.db')
    fs.mkdirSync(path.dirname(dbPath), { recursive: true })
    const db = new DatabaseSync(dbPath)
    initSchema(db)
    seedIfEmpty(db)
    globalForDb.__remdaDb = db
  }
  return globalForDb.__remdaDb
}
