import { eq } from 'drizzle-orm'
import { cookies, headers } from 'next/headers'
import type { Role } from '../data'
import { SESSION_COOKIE, signSessionToken, verifySessionToken } from './crypto'
import { getDb, schema, type DbOrTx } from './db'

export { SESSION_COOKIE }
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000

export type MemberRow = {
  id: string
  name: string
  email: string
  role: Role
  avatar: number
  bday: string
  bio: string
  streak: number
  groupId: number | null
}

export function isStaffRole(role: Role): boolean {
  return role === 'admin' || role === 'mentor'
}

export function canEditMediaRole(role: Role): boolean {
  return role === 'team' || isStaffRole(role)
}

export function isDemoModeEnabled(): boolean {
  if (process.env.ENABLE_DEMO_MODE === 'false') return false
  if (process.env.ENABLE_DEMO_MODE === 'true') return true
  return process.env.NODE_ENV !== 'production'
}

export async function getSessionMember(): Promise<MemberRow | null> {
  const store = await cookies()
  const raw = store.get(SESSION_COOKIE)?.value
  if (!raw) return null
  const payload = verifySessionToken(raw)
  if (!payload) return null
  const [row] = await getDb()
    .select({ ...memberColumns, sessionVersion: schema.members.sessionVersion })
    .from(schema.members)
    .where(eq(schema.members.id, payload.sub))
    .limit(1)
  // Token signed before the last password change/reset → treat as signed out.
  if (!row || (payload.v ?? 0) !== row.sessionVersion) return null
  const { sessionVersion: _v, ...member } = row
  return { ...member, role: member.role as Role }
}

/** Columns that make up a MemberRow (never select password_hash into it). */
export const memberColumns = {
  id: schema.members.id,
  name: schema.members.name,
  email: schema.members.email,
  role: schema.members.role,
  avatar: schema.members.avatar,
  bday: schema.members.bday,
  bio: schema.members.bio,
  streak: schema.members.streak,
  groupId: schema.members.groupId,
}

export async function findMember(id: string, db: DbOrTx = getDb()): Promise<MemberRow | null> {
  const [row] = await db.select(memberColumns).from(schema.members).where(eq(schema.members.id, id)).limit(1)
  return row ? { ...row, role: row.role as Role } : null
}

/** Signs a session for the member's current session_version (pass it when already known). */
export async function setSessionCookie(memberId: string, sessionVersion?: number) {
  const store = await cookies()
  const hdrs = await headers()
  const isHttps = hdrs.get('x-forwarded-proto') === 'https' || process.env.COOKIE_SECURE === 'true'
  let v = sessionVersion
  if (v === undefined) {
    const [row] = await getDb().select({ v: schema.members.sessionVersion }).from(schema.members).where(eq(schema.members.id, memberId)).limit(1)
    v = row?.v ?? 0
  }
  const token = signSessionToken({ sub: memberId, exp: Date.now() + SESSION_TTL_MS, v })
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  })
}

/**
 * Best-effort client IP for rate limiting (Vercel and most reverse proxies set x-forwarded-for).
 * Returns null when unknown — callers must then skip IP-based limits, otherwise every visitor would share
 * one bucket and block each other.
 */
export async function clientIp(): Promise<string | null> {
  const h = await headers()
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip')?.trim() || null
}

export async function clearSessionCookie() {
  const store = await cookies()
  store.delete(SESSION_COOKIE)
}
