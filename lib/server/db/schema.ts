/**
 * Database schema (PostgreSQL, Drizzle ORM).
 * Table/column names are snake_case and match docs/DATABASE.md.
 * After editing: `pnpm db:generate` -> review the SQL in drizzle/ -> `pnpm db:migrate`.
 */
import { sql } from 'drizzle-orm'
import { boolean, date, index, integer, pgTable, primaryKey, smallint, text, timestamp, unique, uniqueIndex, type AnyPgColumn } from 'drizzle-orm/pg-core'

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
const id = () => integer('id').primaryKey().generatedByDefaultAsIdentity()

export const members = pgTable(
  'members',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    role: text('role').notNull(),
    avatar: integer('avatar').notNull().default(0),
    bday: text('bday').notNull().default('01-01'),
    bio: text('bio').notNull().default(''),
    streak: integer('streak').notNull().default(0),
    /** Bumped on password change/reset; session tokens carrying an older version are rejected. */
    sessionVersion: integer('session_version').notNull().default(0),
    /** The member's small group (kelompok kecil). One group per member by design. */
    groupId: integer('group_id').references((): AnyPgColumn => smallGroups.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('members_email_lower_idx').on(sql`lower(${t.email})`)],
)

export const attendanceSessions = pgTable(
  'attendance_sessions',
  {
    id: id(),
    title: text('title').notNull(),
    qrToken: text('qr_token').notNull(),
    pin: text('pin').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdBy: text('created_by').notNull(),
    active: boolean('active').notNull().default(true),
  },
  (t) => [index('attendance_sessions_active_idx').on(t.active)],
)

export const attendanceLogs = pgTable(
  'attendance_logs',
  {
    id: id(),
    sessionId: integer('session_id').notNull().references(() => attendanceSessions.id, { onDelete: 'cascade' }),
    memberId: text('member_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
    checkedInAt: timestamp('checked_in_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('attendance_logs_session_member_uq').on(t.sessionId, t.memberId),
    index('attendance_logs_member_idx').on(t.memberId),
  ],
)

export const prayers = pgTable(
  'prayers',
  {
    id: id(),
    authorId: text('author_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
    anon: boolean('anon').notNull().default(false),
    /** Set = visible only to that group's members (+ staff for moderation). */
    groupId: integer('group_id').references((): AnyPgColumn => smallGroups.id, { onDelete: 'cascade' }),
    cat: text('cat').notNull(),
    text: text('text').notNull(),
    basePrays: integer('base_prays').notNull().default(0),
    answered: boolean('answered').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index('prayers_created_at_idx').on(t.createdAt)],
)

export const prayerPrays = pgTable(
  'prayer_prays',
  {
    prayerId: integer('prayer_id').notNull().references(() => prayers.id, { onDelete: 'cascade' }),
    memberId: text('member_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.prayerId, t.memberId] })],
)

export const prayerComments = pgTable('prayer_comments', {
  id: id(),
  prayerId: integer('prayer_id').notNull().references(() => prayers.id, { onDelete: 'cascade' }),
  authorId: text('author_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
  authorName: text('author_name').notNull(),
  text: text('text').notNull(),
  createdAt: createdAt(),
})

export const prayerUpdates = pgTable('prayer_updates', {
  id: id(),
  prayerId: integer('prayer_id').notNull().references(() => prayers.id, { onDelete: 'cascade' }),
  atLabel: text('at_label').notNull(),
  text: text('text').notNull(),
})

export const prayerReports = pgTable(
  'prayer_reports',
  {
    id: id(),
    prayerId: integer('prayer_id').notNull().references(() => prayers.id, { onDelete: 'cascade' }),
    reporterId: text('reporter_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
    reason: text('reason').notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique('prayer_reports_prayer_reporter_uq').on(t.prayerId, t.reporterId)],
)

export const songs = pgTable('songs', {
  id: id(),
  title: text('title').notNull(),
  artist: text('artist').notNull(),
  type: text('type').notNull(),
  keySig: text('key_sig').notNull(),
  lyrics: text('lyrics').notNull(),
})

export const mediaItems = pgTable('media_items', {
  id: id(),
  kind: text('kind').notNull(),
  title: text('title').notNull(),
  byName: text('by_name').notNull(),
  dateLabel: text('date_label').notNull().default(''),
  yt: text('yt').notNull().default(''),
  slides: text('slides').array().notNull().default(sql`'{}'::text[]`),
})

export const events = pgTable('events', {
  id: id(),
  title: text('title').notNull(),
  place: text('place').notNull(),
  /** When the event starts. "Upcoming" = (ends_at ?? starts_at) is in the future. */
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  /** Optional end for multi-day events (e.g. a retreat). */
  endsAt: timestamp('ends_at', { withTimezone: true }),
  desc: text('desc').notNull(),
  baseGoing: integer('base_going').notNull().default(0),
}, (t) => [index('events_starts_at_idx').on(t.startsAt)])

export const eventRsvps = pgTable(
  'event_rsvps',
  {
    eventId: integer('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
    memberId: text('member_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.eventId, t.memberId] })],
)

export const mails = pgTable(
  'mails',
  {
    id: id(),
    fromId: text('from_id').notNull(),
    fromName: text('from_name').notNull(),
    toId: text('to_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    opened: boolean('opened').notNull().default(false),
    thanked: boolean('thanked').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index('mails_to_idx').on(t.toId), index('mails_from_idx').on(t.fromId)],
)

export const gameScores = pgTable('game_scores', {
  memberId: text('member_id').primaryKey().references(() => members.id, { onDelete: 'cascade' }),
  trivia: integer('trivia').notNull().default(0),
  scramble: integer('scramble').notNull().default(0),
  guess: integer('guess').notNull().default(0),
})

export const bookmarks = pgTable(
  'bookmarks',
  {
    memberId: text('member_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
    verseIdx: integer('verse_idx').notNull(),
  },
  (t) => [primaryKey({ columns: [t.memberId, t.verseIdx] })],
)

/** Rate-limit log for auth endpoints (login failures, registrations, resets). Rows are pruned as they age out. */
export const authAttempts = pgTable(
  'auth_attempts',
  {
    id: id(),
    key: text('key').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('auth_attempts_key_created_idx').on(t.key, t.createdAt)],
)

/** One-time password reset links created by staff. Only the SHA-256 of the token is stored. */
export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: id(),
    memberId: text('member_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    createdBy: text('created_by').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('password_reset_tokens_hash_uq').on(t.tokenHash), index('password_reset_tokens_member_idx').on(t.memberId)],
)

/* ---------------- Small groups (kelompok kecil) ---------------- */

export const smallGroups = pgTable('small_groups', {
  id: id(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  /** Must also be a member of the group (routes keep members.group_id in sync). */
  leaderId: text('leader_id').references((): AnyPgColumn => members.id, { onDelete: 'set null' }),
  /** 0 = Sunday … 6 = Saturday; null = not scheduled. */
  meetingDay: smallint('meeting_day'),
  /** "HH:mm" in WIB. */
  meetingTime: text('meeting_time'),
  meetingPlace: text('meeting_place').notNull().default(''),
  createdAt: createdAt(),
})

export const groupAnnouncements = pgTable(
  'group_announcements',
  {
    id: id(),
    groupId: integer('group_id').notNull().references(() => smallGroups.id, { onDelete: 'cascade' }),
    authorId: text('author_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('group_announcements_group_idx').on(t.groupId, t.createdAt)],
)

export const groupMeetings = pgTable(
  'group_meetings',
  {
    id: id(),
    groupId: integer('group_id').notNull().references(() => smallGroups.id, { onDelete: 'cascade' }),
    /** Calendar date of the meeting (WIB). One record per group per day. */
    heldOn: date('held_on', { mode: 'string' }).notNull(),
    note: text('note').notNull().default(''),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique('group_meetings_group_day_uq').on(t.groupId, t.heldOn)],
)

export const groupAttendance = pgTable(
  'group_attendance',
  {
    meetingId: integer('meeting_id').notNull().references(() => groupMeetings.id, { onDelete: 'cascade' }),
    memberId: text('member_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.meetingId, t.memberId] })],
)
