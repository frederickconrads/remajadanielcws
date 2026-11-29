import { eq, sql } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { setSessionCookie } from '@/lib/server/auth'
import { hashPassword, verifyPassword } from '@/lib/server/crypto'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth, tooManyAttempts } from '@/lib/server/http'
import { checkLimit, hitLimit, LIMITS } from '@/lib/server/rate-limit'

/**
 * Change own password. Requires the current password; bumps session_version so every other device is
 * signed out, then re-issues this browser's cookie so the current session continues.
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const limit = LIMITS.passwordChange(auth.member.id)
  const allowed = await checkLimit(limit)
  if (!allowed.ok) return tooManyAttempts(allowed.retryAfterSec)

  const body = (await req.json().catch(() => ({}))) as { current?: string; next?: string }
  const current = body.current ?? ''
  const next = body.next ?? ''
  if (next.length < 6 || next.length > 200) return jsonErr('Password baru minimal 6 karakter', 400)
  if (next === current) return jsonErr('Password baru harus berbeda dari password lama', 400)

  const db = getDb()
  const [row] = await db.select({ hash: s.members.passwordHash }).from(s.members).where(eq(s.members.id, auth.member.id)).limit(1)
  if (!row || !verifyPassword(current, row.hash)) {
    await hitLimit(limit.key)
    return jsonErr('Password lama salah', 400)
  }

  const [updated] = await db
    .update(s.members)
    .set({ passwordHash: hashPassword(next), sessionVersion: sql`${s.members.sessionVersion} + 1` })
    .where(eq(s.members.id, auth.member.id))
    .returning({ v: s.members.sessionVersion })

  await setSessionCookie(auth.member.id, updated.v)
  return jsonOk({ ok: true })
}
