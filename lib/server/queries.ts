import { and, asc, count, desc, eq, inArray, isNull, or } from 'drizzle-orm'
import type { EventT, GroupT, Mail, Member, PPT, Prayer, Role, Song, Vid } from '../data'
import { isDemoModeEnabled, isStaffRole, type MemberRow } from './auth'
import { getDb, schema as s } from './db'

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

function groupBy<T, K, V>(rows: T[], key: (r: T) => K, value: (r: T) => V): Map<K, V[]> {
  const map = new Map<K, V[]>()
  for (const r of rows) {
    const k = key(r)
    const arr = map.get(k)
    if (arr) arr.push(value(r))
    else map.set(k, [value(r)])
  }
  return map
}

/**
 * What a signed-out visitor gets: no community data at all. The whole app (prayers, members, songs…) is
 * members-only; public pages (/welcome, /login, /register) render from static content.
 */
function guestPayload() {
  return {
    me: null,
    demoMode: isDemoModeEnabled(),
    members: [] as Member[],
    prayers: [] as Prayer[],
    songs: [] as Song[],
    ppts: [] as PPT[],
    podcasts: [] as Vid[],
    testimonies: [] as Vid[],
    events: [] as EventT[],
    rsvp: [] as number[],
    mails: [] as Mail[],
    sent: [] as { to: string; text: string }[],
    bookmarks: [] as number[],
    points: { trivia: 0, scramble: 0, guess: 0 },
    activeSession: null as ActiveSessionInfo | null,
    adminOverview: null as AdminOverview | null,
    groups: [] as GroupT[],
  }
}

/**
 * Small groups visible to the viewer: staff get every group, everyone else only their own.
 * Announcements and meetings are capped per group (newest first).
 */
async function loadGroups(me: MemberRow, isStaff: boolean, members: Member[]): Promise<GroupT[]> {
  const db = getDb()
  if (!isStaff && me.groupId === null) return []
  const groupRows = await db
    .select()
    .from(s.smallGroups)
    .where(isStaff ? undefined : eq(s.smallGroups.id, me.groupId!))
    .orderBy(asc(s.smallGroups.name), asc(s.smallGroups.id))
  if (groupRows.length === 0) return []
  const ids = groupRows.map((g) => g.id)

  const [annRows, meetingRows] = await Promise.all([
    db.select({
      id: s.groupAnnouncements.id, groupId: s.groupAnnouncements.groupId, authorId: s.groupAnnouncements.authorId,
      authorName: s.members.name, text: s.groupAnnouncements.text, createdAt: s.groupAnnouncements.createdAt,
    })
      .from(s.groupAnnouncements)
      .innerJoin(s.members, eq(s.members.id, s.groupAnnouncements.authorId))
      .where(inArray(s.groupAnnouncements.groupId, ids))
      .orderBy(desc(s.groupAnnouncements.createdAt), desc(s.groupAnnouncements.id)),
    db.select().from(s.groupMeetings).where(inArray(s.groupMeetings.groupId, ids))
      .orderBy(desc(s.groupMeetings.heldOn), desc(s.groupMeetings.id)),
  ])
  const meetingIds = meetingRows.map((m) => m.id)
  const attRows = meetingIds.length
    ? await db.select().from(s.groupAttendance).where(inArray(s.groupAttendance.meetingId, meetingIds))
    : []
  const attendees = groupBy(attRows, (r) => r.meetingId, (r) => r.memberId)
  const anns = groupBy(annRows, (r) => r.groupId, (r) => ({ id: r.id, authorId: r.authorId, authorName: r.authorName, text: r.text, createdAt: r.createdAt.toISOString() }))
  const meets = groupBy(meetingRows, (r) => r.groupId, (r) => ({ id: r.id, heldOn: r.heldOn, note: r.note, attendees: attendees.get(r.id) ?? [] }))

  return groupRows.map((g) => ({
    id: g.id,
    name: g.name,
    description: g.description,
    leaderId: g.leaderId,
    meetingDay: g.meetingDay,
    meetingTime: g.meetingTime,
    meetingPlace: g.meetingPlace,
    memberIds: members.filter((m) => m.groupId === g.id).map((m) => m.id),
    announcements: (anns.get(g.id) ?? []).slice(0, 30),
    meetings: (meets.get(g.id) ?? []).slice(0, 30),
  }))
}

/** The single read model. Every mutation returns this so the client can replace its state. */
export async function getBootstrapPayload(me: MemberRow | null) {
  if (!me) return guestPayload()
  const db = getDb()
  const isStaff = me ? isStaffRole(me.role) : false
  const meId = me?.id ?? ''

  const [activeSess] = await db
    .select()
    .from(s.attendanceSessions)
    .where(eq(s.attendanceSessions.active, true))
    .orderBy(desc(s.attendanceSessions.id))
    .limit(1)

  const [
    memberRows,
    prayerRows,
    prayCounts,
    myPrays,
    commentRows,
    updateRows,
    songRows,
    mediaRows,
    rsvpCounts,
    myRsvps,
    eventRows,
    mailRows,
    sentRows,
    bookmarkRows,
    scoreRows,
    checkedInRows,
  ] = await Promise.all([
    db.select({ id: s.members.id, name: s.members.name, role: s.members.role, avatar: s.members.avatar, bday: s.members.bday, bio: s.members.bio, groupId: s.members.groupId })
      .from(s.members).orderBy(asc(s.members.createdAt), asc(s.members.id)),
    // Group-only prayers: visible to that group, their author, and staff (moderation).
    db.select().from(s.prayers)
      .where(isStaff ? undefined : or(isNull(s.prayers.groupId), eq(s.prayers.authorId, meId), me.groupId !== null ? eq(s.prayers.groupId, me.groupId) : undefined))
      .orderBy(desc(s.prayers.createdAt), desc(s.prayers.id)),
    db.select({ prayerId: s.prayerPrays.prayerId, c: count() }).from(s.prayerPrays).groupBy(s.prayerPrays.prayerId),
    me ? db.select({ prayerId: s.prayerPrays.prayerId }).from(s.prayerPrays).where(eq(s.prayerPrays.memberId, meId)) : [],
    db.select({ prayerId: s.prayerComments.prayerId, author: s.prayerComments.authorName, text: s.prayerComments.text })
      .from(s.prayerComments).orderBy(asc(s.prayerComments.id)),
    db.select({ prayerId: s.prayerUpdates.prayerId, at: s.prayerUpdates.atLabel, text: s.prayerUpdates.text })
      .from(s.prayerUpdates).orderBy(asc(s.prayerUpdates.id)),
    db.select().from(s.songs).orderBy(desc(s.songs.id)),
    db.select().from(s.mediaItems).orderBy(desc(s.mediaItems.id)),
    db.select({ eventId: s.eventRsvps.eventId, c: count() }).from(s.eventRsvps).groupBy(s.eventRsvps.eventId),
    me ? db.select({ eventId: s.eventRsvps.eventId }).from(s.eventRsvps).where(eq(s.eventRsvps.memberId, meId)) : [],
    db.select().from(s.events).orderBy(asc(s.events.startsAt), asc(s.events.id)),
    me ? db.select().from(s.mails).where(eq(s.mails.toId, meId)).orderBy(desc(s.mails.id)) : [],
    me
      ? db.select({ text: s.mails.text, to: s.members.name }).from(s.mails)
          .innerJoin(s.members, eq(s.members.id, s.mails.toId)).where(eq(s.mails.fromId, meId)).orderBy(desc(s.mails.id))
      : [],
    me ? db.select({ idx: s.bookmarks.verseIdx }).from(s.bookmarks).where(eq(s.bookmarks.memberId, meId)).orderBy(asc(s.bookmarks.verseIdx)) : [],
    me ? db.select().from(s.gameScores).where(eq(s.gameScores.memberId, meId)).limit(1) : [],
    me && activeSess
      ? db.select({ id: s.attendanceLogs.id }).from(s.attendanceLogs)
          .where(and(eq(s.attendanceLogs.sessionId, activeSess.id), eq(s.attendanceLogs.memberId, meId))).limit(1)
      : [],
  ])

  const members: Member[] = memberRows.map((m) => ({
    id: m.id,
    name: m.name,
    role: m.role as Role,
    avatar: m.avatar,
    bday: isStaff ? m.bday : '',
    bio: m.bio,
    groupId: m.groupId,
  }))

  const prayCountMap = new Map(prayCounts.map((r) => [r.prayerId, r.c]))
  const myPraysSet = new Set(myPrays.map((r) => r.prayerId))
  const commentMap = groupBy(commentRows, (r) => r.prayerId, (r) => ({ author: r.author, text: r.text }))
  const updateMap = groupBy(updateRows, (r) => r.prayerId, (r) => ({ at: r.at, text: r.text }))

  const prayers: Prayer[] = prayerRows.map((p) => {
    const isMine = Boolean(me && p.authorId === me.id)
    // Mask anonymous authorId unless the viewer is the author or staff
    const visibleAuthorId = p.anon && !isMine && !isStaff ? 'anon' : p.authorId
    return {
      id: p.id,
      authorId: visibleAuthorId,
      anon: p.anon,
      cat: p.cat as Prayer['cat'],
      text: p.text,
      createdAt: p.createdAt.toISOString(),
      prays: p.basePrays + (prayCountMap.get(p.id) ?? 0),
      prayed: myPraysSet.has(p.id),
      answered: p.answered,
      groupId: p.groupId,
      comments: commentMap.get(p.id) ?? [],
      updates: updateMap.get(p.id) ?? [],
    }
  })

  const songs: Song[] = songRows.map((x) => ({ id: x.id, title: x.title, artist: x.artist, type: x.type as Song['type'], key: x.keySig, lyrics: x.lyrics }))

  const ppts: PPT[] = mediaRows
    .filter((m) => m.kind === 'ppt')
    .map((m) => ({ id: m.id, title: m.title, date: m.dateLabel, speaker: m.byName, slides: m.slides }))
  const toVid = (m: (typeof mediaRows)[number]): Vid => ({ id: m.id, title: m.title, yt: m.yt, by: m.byName })
  const podcasts = mediaRows.filter((m) => m.kind === 'pod').map(toVid)
  const testimonies = mediaRows.filter((m) => m.kind === 'vid').map(toVid)

  const rsvpCountMap = new Map(rsvpCounts.map((r) => [r.eventId, r.c]))
  const events: EventT[] = eventRows.map((e) => ({
    id: e.id,
    title: e.title,
    startsAt: e.startsAt.toISOString(),
    endsAt: e.endsAt ? e.endsAt.toISOString() : null,
    place: e.place,
    desc: e.desc,
    going: e.baseGoing + (rsvpCountMap.get(e.id) ?? 0),
  }))

  const mails: Mail[] = mailRows.map((m) => ({ id: m.id, from: m.fromName, text: m.text, opened: m.opened, thanked: m.thanked }))
  const sent = sentRows.map((r) => ({ to: r.to, text: r.text }))
  const bookmarks = bookmarkRows.map((b) => b.idx)
  const score = scoreRows[0]
  const points = score ? { trivia: score.trivia, scramble: score.scramble, guess: score.guess } : { trivia: 0, scramble: 0, guess: 0 }

  const activeSession: ActiveSessionInfo | null =
    isStaff && activeSess
      ? { id: activeSess.id, title: activeSess.title, qrToken: activeSess.qrToken, pin: activeSess.pin, expiresAt: activeSess.expiresAt.toISOString() }
      : null

  let adminOverview: AdminOverview | null = null
  if (isStaff) {
    const [[attended], reportRows] = await Promise.all([
      activeSess
        ? db.select({ c: count() }).from(s.attendanceLogs).where(eq(s.attendanceLogs.sessionId, activeSess.id))
        : Promise.resolve([{ c: 0 }]),
      db.select({
        id: s.prayerReports.id,
        prayerId: s.prayerReports.prayerId,
        prayerText: s.prayers.text,
        reporterName: s.members.name,
        reason: s.prayerReports.reason,
        createdAt: s.prayerReports.createdAt,
      })
        .from(s.prayerReports)
        .innerJoin(s.prayers, eq(s.prayers.id, s.prayerReports.prayerId))
        .innerJoin(s.members, eq(s.members.id, s.prayerReports.reporterId))
        .orderBy(desc(s.prayerReports.id))
        .limit(20),
    ])
    adminOverview = {
      attendedThisWeek: attended.c,
      reports: reportRows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    }
  }

  return {
    me: me ? { ...me, checkedIn: checkedInRows.length > 0 } : null,
    demoMode: isDemoModeEnabled(),
    members,
    prayers,
    songs,
    ppts,
    podcasts,
    testimonies,
    events,
    rsvp: myRsvps.map((r) => r.eventId),
    mails,
    sent,
    bookmarks,
    points,
    activeSession,
    adminOverview,
    groups: await loadGroups(me, isStaff, members),
  }
}

export type BootstrapPayload = Awaited<ReturnType<typeof getBootstrapPayload>>
