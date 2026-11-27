import { cookies, headers } from 'next/headers'
import type { Role } from '../data'
import { signSessionToken, verifySessionToken } from './crypto'
import { getDb } from './db'

export const SESSION_COOKIE = 'remda_session'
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
  const db = getDb()
  const row = db
    .prepare('SELECT id, name, email, role, avatar, bday, bio, streak FROM members WHERE id = ?')
    .get(payload.sub) as MemberRow | undefined
  return row ?? null
}

export async function setSessionCookie(memberId: string) {
  const store = await cookies()
  const hdrs = await headers()
  const isHttps = hdrs.get('x-forwarded-proto') === 'https' || process.env.COOKIE_SECURE === 'true'
  const token = signSessionToken({ sub: memberId, exp: Date.now() + SESSION_TTL_MS })
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  })
}

export async function clearSessionCookie() {
  const store = await cookies()
  store.delete(SESSION_COOKIE)
}
