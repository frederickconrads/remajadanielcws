import { NextResponse } from 'next/server'
import { canEditMediaRole, getSessionMember, isStaffRole, type MemberRow } from './auth'

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status })
}

export function jsonErr(error: string, status = 400) {
  return NextResponse.json({ error }, { status })
}

export async function requireAuth(): Promise<{ member: MemberRow } | { response: NextResponse }> {
  const member = await getSessionMember()
  if (!member) return { response: jsonErr('Unauthorized', 401) }
  return { member }
}

export async function requireStaff(): Promise<{ member: MemberRow } | { response: NextResponse }> {
  const auth = await requireAuth()
  if ('response' in auth) return auth
  if (!isStaffRole(auth.member.role)) return { response: jsonErr('Forbidden', 403) }
  return auth
}

export async function requireMediaEditor(): Promise<{ member: MemberRow } | { response: NextResponse }> {
  const auth = await requireAuth()
  if ('response' in auth) return auth
  if (!canEditMediaRole(auth.member.role)) return { response: jsonErr('Forbidden', 403) }
  return auth
}

/** Parses a positive integer route param; returns null for anything else ("1.5", "-1", "abc"). */
export function parseId(raw: string): number | null {
  if (!/^\d{1,9}$/.test(raw)) return null
  const n = Number(raw)
  return n > 0 ? n : null
}

/** True when a Postgres error (possibly wrapped by Drizzle) is a unique-constraint violation. */
export function isUniqueViolation(e: unknown): boolean {
  const err = e as { code?: string; cause?: { code?: string } } | null
  return err?.code === '23505' || err?.cause?.code === '23505'
}

/** 429 with a Retry-After header and a friendly Indonesian message. */
export function tooManyAttempts(retryAfterSec: number, what = 'Terlalu banyak percobaan') {
  const wait = retryAfterSec < 60 ? `${retryAfterSec} detik` : `${Math.ceil(retryAfterSec / 60)} menit`
  return NextResponse.json({ error: `${what}. Coba lagi dalam ${wait}.` }, { status: 429, headers: { 'Retry-After': String(retryAfterSec) } })
}
