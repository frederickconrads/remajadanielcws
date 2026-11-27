import type { EventT, Mail, Member, PPT, Prayer, Role, Song, Vid } from '../data'
import { isDemoModeEnabled, isStaffRole, type MemberRow } from './auth'
import { getDb } from './db'

export type ActiveSessionInfo = {
  id: number
  title: string
  qrToken: string
  pin: string
  expiresAt: string
}

export type PrayerReportView = {
  id: number
  prayerId: number
  prayerText: string
  reporterName: string
  reason: string
  createdAt: string
}

export type AdminOverview = {
  attendedThisWeek: number
  reports: PrayerReportView[]
}

export function getBootstrapPayload(me: MemberRow | null) {
  const db = getDb()
  const isStaff = me ? isStaffRole(me.role) : false

  const activeSess = db
    .prepare('SELECT id, title, qr_token, pin, expires_at FROM attendance_sessions WHERE active = 1 ORDER BY id DESC LIMIT 1')
    .get() as { id: number; title: string; qr_token: string; pin: string; expires_at: string } | undefined

  const checkedIn = Boolean(
    me &&
      activeSess &&
      db
        .prepare('SELECT 1 FROM attendance_logs WHERE session_id = ? AND member_id = ?')
        .get(activeSess.id, me.id),
  )

  const memberRows = db
    .prepare('SELECT id, name, role, avatar, bday, bio FROM members ORDER BY rowid ASC')
    .all() as { id: string; name: string; role: Role; avatar: number; bday: string; bio: string }[]

  const members: Member[] = memberRows.map((m) => ({
    id: m.id,
    name: m.name,
    role: m.role,
    avatar: m.avatar,
    bday: isStaff ? m.bday : '',
    bio: m.bio,
  }))

  const prayerRows = db
    .prepare('SELECT id, author_id, anon, cat, text, base_prays, answered, created_at FROM prayers ORDER BY created_at DESC, id DESC')
    .all() as {
    id: number
    author_id: string
    anon: number
    cat: Prayer['cat']
    text: string
    base_prays: number
    answered: number
    created_at: string
  }[]

  const praysCounts = db
    .prepare('SELECT prayer_id, COUNT(*) AS c FROM prayer_prays GROUP BY prayer_id')
    .all() as { prayer_id: number; c: number }[]
  const prayCountMap = new Map(praysCounts.map((r) => [r.prayer_id, r.c]))

  const myPraysSet = new Set(
    me
      ? (db.prepare('SELECT prayer_id FROM prayer_prays WHERE member_id = ?').all(me.id) as { prayer_id: number }[]).map(
          (r) => r.prayer_id,
        )
      : [],
  )

  const commentRows = db
    .prepare('SELECT prayer_id, author_name, text FROM prayer_comments ORDER BY id ASC')
    .all() as { prayer_id: number; author_name: string; text: string }[]
  const commentMap = new Map<number, { author: string; text: string }[]>()
  for (const c of commentRows) {
    const arr = commentMap.get(c.prayer_id) ?? []
    arr.push({ author: c.author_name, text: c.text })
    commentMap.set(c.prayer_id, arr)
  }

  const updateRows = db
    .prepare('SELECT prayer_id, at_label, text FROM prayer_updates ORDER BY id ASC')
    .all() as { prayer_id: number; at_label: string; text: string }[]
  const updateMap = new Map<number, { at: string; text: string }[]>()
  for (const u of updateRows) {
    const arr = updateMap.get(u.prayer_id) ?? []
    arr.push({ at: u.at_label, text: u.text })
    updateMap.set(u.prayer_id, arr)
  }

  const prayers: Prayer[] = prayerRows.map((p) => {
    const isMine = Boolean(me && p.author_id === me.id)
    // Mask anonymous authorId in API output unless viewer is owner or staff
    const visibleAuthorId = p.anon && !isMine && !isStaff ? 'anon' : p.author_id
    return {
      id: p.id,
      authorId: visibleAuthorId,
      anon: Boolean(p.anon),
      cat: p.cat,
      text: p.text,
      createdAt: p.created_at,
      prays: p.base_prays + (prayCountMap.get(p.id) ?? 0),
      prayed: myPraysSet.has(p.id),
      answered: Boolean(p.answered),
      comments: commentMap.get(p.id) ?? [],
      updates: updateMap.get(p.id) ?? [],
    }
  })

  const songs = (
    db.prepare('SELECT id, title, artist, type, key_sig, lyrics FROM songs ORDER BY id DESC').all() as {
      id: number
      title: string
      artist: string
      type: Song['type']
      key_sig: string
      lyrics: string
    }[]
  ).map((s) => ({ id: s.id, title: s.title, artist: s.artist, type: s.type, key: s.key_sig, lyrics: s.lyrics }))

  const mediaRows = db
    .prepare('SELECT id, kind, title, by_name, date_label, yt, slides_json FROM media_items ORDER BY id DESC')
    .all() as { id: number; kind: 'ppt' | 'pod' | 'vid'; title: string; by_name: string; date_label: string; yt: string; slides_json: string }[]

  const ppts: PPT[] = mediaRows
    .filter((m) => m.kind === 'ppt')
    .map((m) => ({
      id: m.id,
      title: m.title,
      date: m.date_label,
      speaker: m.by_name,
      slides: JSON.parse(m.slides_json) as string[],
    }))

  const podcasts: Vid[] = mediaRows
    .filter((m) => m.kind === 'pod')
    .map((m) => ({ id: m.id, title: m.title, yt: m.yt, by: m.by_name }))

  const testimonies: Vid[] = mediaRows
    .filter((m) => m.kind === 'vid')
    .map((m) => ({ id: m.id, title: m.title, yt: m.yt, by: m.by_name }))

  const rsvpCounts = db
    .prepare('SELECT event_id, COUNT(*) AS c FROM event_rsvps GROUP BY event_id')
    .all() as { event_id: number; c: number }[]
  const rsvpCountMap = new Map(rsvpCounts.map((r) => [r.event_id, r.c]))

  const events: EventT[] = (
    db.prepare('SELECT id, title, date_label, time_label, place, upcoming, desc, base_going FROM events ORDER BY id ASC').all() as {
      id: number
      title: string
      date_label: string
      time_label: string
      place: string
      upcoming: number
      desc: string
      base_going: number
    }[]
  ).map((e) => ({
    id: e.id,
    title: e.title,
    date: e.date_label,
    time: e.time_label,
    place: e.place,
    upcoming: Boolean(e.upcoming),
    desc: e.desc,
    going: e.base_going + (rsvpCountMap.get(e.id) ?? 0),
  }))

  const rsvp = me
    ? (db.prepare('SELECT event_id FROM event_rsvps WHERE member_id = ?').all(me.id) as { event_id: number }[]).map(
        (r) => r.event_id,
      )
    : []

  const mails: Mail[] = me
    ? (
        db.prepare('SELECT id, from_name, text, opened, thanked FROM mails WHERE to_id = ? ORDER BY id DESC').all(me.id) as {
          id: number
          from_name: string
          text: string
          opened: number
          thanked: number
        }[]
      ).map((m) => ({ id: m.id, from: m.from_name, text: m.text, opened: Boolean(m.opened), thanked: Boolean(m.thanked) }))
    : []

  const sent = me
    ? (
        db
          .prepare(
            'SELECT m.text, r.name AS to_name FROM mails m JOIN members r ON r.id = m.to_id WHERE m.from_id = ? ORDER BY m.id DESC',
          )
          .all(me.id) as { text: string; to_name: string }[]
      ).map((s) => ({ to: s.to_name, text: s.text }))
    : []

  const bookmarks = me
    ? (db.prepare('SELECT verse_idx FROM bookmarks WHERE member_id = ? ORDER BY verse_idx ASC').all(me.id) as { verse_idx: number }[]).map(
        (b) => b.verse_idx,
      )
    : []

  const scoreRow = me
    ? (db.prepare('SELECT trivia, scramble, guess FROM game_scores WHERE member_id = ?').get(me.id) as
        | { trivia: number; scramble: number; guess: number }
        | undefined)
    : undefined

  const points = scoreRow ?? { trivia: 0, scramble: 0, guess: 0 }

  const activeSession: ActiveSessionInfo | null =
    isStaff && activeSess
      ? {
          id: activeSess.id,
          title: activeSess.title,
          qrToken: activeSess.qr_token,
          pin: activeSess.pin,
          expiresAt: activeSess.expires_at,
        }
      : null

  let adminOverview: AdminOverview | null = null
  if (isStaff) {
    const attendRow = activeSess
      ? (db.prepare('SELECT COUNT(*) AS c FROM attendance_logs WHERE session_id = ?').get(activeSess.id) as { c: number })
      : { c: 0 }
    const reportRows = db
      .prepare(
        `SELECT r.id, r.prayer_id, p.text AS prayer_text, m.name AS reporter_name, r.reason, r.created_at
         FROM prayer_reports r
         JOIN prayers p ON p.id = r.prayer_id
         JOIN members m ON m.id = r.reporter_id
         ORDER BY r.id DESC
         LIMIT 20`,
      )
      .all() as { id: number; prayer_id: number; prayer_text: string; reporter_name: string; reason: string; created_at: string }[]

    adminOverview = {
      attendedThisWeek: attendRow.c,
      reports: reportRows.map((r) => ({
        id: r.id,
        prayerId: r.prayer_id,
        prayerText: r.prayer_text,
        reporterName: r.reporter_name,
        reason: r.reason,
        createdAt: r.created_at,
      })),
    }
  }

  return {
    me: me ? { ...me, checkedIn } : null,
    demoMode: isDemoModeEnabled(),
    members,
    prayers,
    songs,
    ppts,
    podcasts,
    testimonies,
    events,
    rsvp,
    mails,
    sent,
    bookmarks,
    points,
    activeSession,
    adminOverview,
  }
}
