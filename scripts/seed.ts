/**
 * Demo data seeding, shared by the CLI (scripts/db-seed.ts) and the API test suite (tests/api).
 */
import { inArray, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { EVENTS, GROUPS, MAILS, MEMBERS, PODCASTS, PPTS, PRAYERS, SONGS, TESTIMONIES } from '../lib/data'
import { nextSundayServiceMs, wibToIso } from '../lib/format'
import { generateQrToken, hashPassword } from '../lib/server/crypto'
import { todayWIB } from '../lib/server/group-input'
import * as s from '../lib/server/db/schema'

type SeedDb = NodePgDatabase<typeof s>

/** Empties every application table (identity counters restart at 1). */
export async function truncateAll(db: SeedDb) {
  await db.execute(sql`TRUNCATE members, attendance_sessions, attendance_logs, prayers, prayer_prays,
    prayer_comments, prayer_updates, prayer_reports, songs, media_items, events, event_rsvps, mails,
    game_scores, bookmarks, auth_attempts, password_reset_tokens, small_groups, group_announcements,
    group_meetings, group_attendance RESTART IDENTITY CASCADE`)
}

export async function countMembers(db: SeedDb): Promise<number> {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(s.members)
  return count
}

/** Inserts the demo dataset (password remda123, attendance PIN 2026). Expects empty tables. */
export async function insertSeedData(db: SeedDb) {
  await db.transaction(async (tx) => {
    const now = Date.now()
    const defaultHash = hashPassword('remda123')

    await tx.insert(s.members).values(
      MEMBERS.map((m, i) => ({
        id: m.id,
        createdAt: new Date(now - (MEMBERS.length - i) * 1000), // keeps the seed order stable
        name: m.name,
        email: `${m.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@remda.local`,
        passwordHash: defaultHash,
        role: m.role,
        avatar: m.avatar,
        bday: m.bday,
        bio: m.id === 'me' ? 'Remaja Daniel sejak 2025. Suka gitar dan kopi susu.' : '',
        streak: m.id === 'me' ? 3 : m.role === 'newcomer' ? 0 : 4,
      })),
    )

    // Active attendance session valid for 7 days (demo convenience), PIN 2026.
    const [sess] = await tx
      .insert(s.attendanceSessions)
      .values({ title: 'Ibadah Remda Minggu', qrToken: generateQrToken(), pin: '2026', expiresAt: new Date(now + 7 * 86_400_000), createdBy: 'm9' })
      .returning({ id: s.attendanceSessions.id })
    await tx.insert(s.attendanceLogs).values(['m2', 'm3', 'm4', 'm5', 'm6', 'm8', 'm9'].map((memberId) => ({ sessionId: sess.id, memberId })))

    const byName = (name: string) => MEMBERS.find((m) => m.name === name)?.id ?? 'm4'
    for (const p of PRAYERS) {
      const [row] = await tx
        .insert(s.prayers)
        .values({
          authorId: p.authorId === 'x' ? 'm10' : p.authorId,
          anon: p.anon,
          cat: p.cat,
          text: p.text,
          basePrays: p.prays,
          answered: p.answered,
          createdAt: new Date(now - p.hoursAgo * 3_600_000),
        })
        .returning({ id: s.prayers.id })
      if (p.comments.length) {
        await tx.insert(s.prayerComments).values(p.comments.map((c) => ({ prayerId: row.id, authorId: byName(c.author), authorName: c.author, text: c.text })))
      }
      if (p.updates.length) {
        await tx.insert(s.prayerUpdates).values(p.updates.map((u) => ({ prayerId: row.id, atLabel: u.at, text: u.text })))
      }
    }

    await tx.insert(s.songs).values(SONGS.map((x) => ({ title: x.title, artist: x.artist, type: x.type, keySig: x.key, lyrics: x.lyrics })))

    await tx.insert(s.mediaItems).values([
      ...PPTS.map((p) => ({ kind: 'ppt', title: p.title, byName: p.speaker, dateLabel: p.date, slides: p.slides })),
      ...PODCASTS.map((v) => ({ kind: 'pod', title: v.title, byName: v.by, yt: v.yt })),
      ...TESTIMONIES.map((v) => ({ kind: 'vid', title: v.title, byName: v.by, yt: v.yt })),
    ])

    await tx.insert(s.events).values(
      EVENTS.map((e) => ({
        title: e.title,
        place: e.place,
        desc: e.desc,
        baseGoing: e.going,
        startsAt: e.startsAt === 'next-sunday' ? new Date(nextSundayServiceMs(now)) : new Date(wibToIso(e.startsAt)),
        endsAt: e.endsAt ? new Date(wibToIso(e.endsAt)) : null,
      })),
    )

    await tx.insert(s.mails).values(MAILS.map((m) => ({ fromId: byName(m.from), fromName: m.from, toId: 'me', text: m.text, opened: m.opened, thanked: m.thanked })))

    await tx.insert(s.bookmarks).values({ memberId: 'me', verseIdx: 2 })
    await tx.insert(s.gameScores).values(MEMBERS.map((m) => ({ memberId: m.id })))

    // Small groups: members, a recent announcement, last week's meeting, and a group-only prayer.
    for (const g of GROUPS) {
      const [group] = await tx
        .insert(s.smallGroups)
        .values({ name: g.name, description: g.description, leaderId: g.leaderId, meetingDay: g.meetingDay, meetingTime: g.meetingTime, meetingPlace: g.meetingPlace })
        .returning({ id: s.smallGroups.id })
      await tx.update(s.members).set({ groupId: group.id }).where(inArray(s.members.id, g.memberIds))
      for (const a of g.announcements) {
        await tx.insert(s.groupAnnouncements).values({ groupId: group.id, authorId: a.authorId, text: a.text, createdAt: new Date(now - a.hoursAgo * 3_600_000) })
      }
      for (const m of g.meetings) {
        const [meeting] = await tx
          .insert(s.groupMeetings)
          .values({ groupId: group.id, heldOn: todayWIB(now - m.daysAgo * 86_400_000), note: m.note, createdBy: g.leaderId })
          .returning({ id: s.groupMeetings.id })
        await tx.insert(s.groupAttendance).values(m.attendees.map((memberId) => ({ meetingId: meeting.id, memberId })))
      }
      for (const p of g.prayers) {
        await tx.insert(s.prayers).values({ authorId: p.authorId, cat: p.cat, text: p.text, groupId: group.id, createdAt: new Date(now - p.hoursAgo * 3_600_000) })
      }
    }
  })
}
