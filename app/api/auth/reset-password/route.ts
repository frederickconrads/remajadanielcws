import { and, eq, gt, isNull, sql } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { clearSessionCookie, clientIp } from '@/lib/server/auth'
import { hashPassword, hashToken } from '@/lib/server/crypto'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, tooManyAttempts } from '@/lib/server/http'
import { checkLimit, hitLimit, LIMITS } from '@/lib/server/rate-limit'

const INVALID_LINK = 'Link reset tidak valid atau sudah kedaluwarsa. Minta link baru ke pengurus.'

async function findValidToken(token: string) {
  if (!/^[\w-]{20,100}$/.test(token)) return null
  const [row] = await getDb()
    .select({ id: s.passwordResetTokens.id, memberId: s.passwordResetTokens.memberId, name: s.members.name })
    .from(s.passwordResetTokens)
    .innerJoin(s.members, eq(s.members.id, s.passwordResetTokens.memberId))
    .where(and(
      eq(s.passwordResetTokens.tokenHash, hashToken(token)),
      isNull(s.passwordResetTokens.usedAt),
      gt(s.passwordResetTokens.expiresAt, new Date()),
    ))
    .limit(1)
  return row ?? null
}

/** GET ?token=… → { valid, name } so the page can greet the member or show "link expired" up front. */
export async function GET(req: NextRequest) {
  const row = await findValidToken(req.nextUrl.searchParams.get('token') ?? '')
  return jsonOk(row ? { valid: true, name: row.name } : { valid: false })
}

/** POST { token, password } → sets the new password, revokes all sessions, consumes the link. */
export async function POST(req: NextRequest) {
  const ip = await clientIp()
  const limit = LIMITS.resetSubmit(ip)
  const allowed = await checkLimit(limit)
  if (!allowed.ok) return tooManyAttempts(allowed.retryAfterSec)
  await hitLimit(limit?.key)

  const body = (await req.json().catch(() => ({}))) as { token?: string; password?: string }
  const password = body.password ?? ''
  if (password.length < 6 || password.length > 200) return jsonErr('Password minimal 6 karakter', 400)

  const row = await findValidToken(body.token ?? '')
  if (!row) return jsonErr(INVALID_LINK, 400)

  const consumed = await getDb().transaction(async (tx) => {
    // Mark used first; the `used_at IS NULL` guard makes a double submit a no-op.
    const used = await tx
      .update(s.passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(and(eq(s.passwordResetTokens.id, row.id), isNull(s.passwordResetTokens.usedAt)))
      .returning({ id: s.passwordResetTokens.id })
    if (used.length === 0) return false
    await tx
      .update(s.members)
      .set({ passwordHash: hashPassword(password), sessionVersion: sql`${s.members.sessionVersion} + 1` })
      .where(eq(s.members.id, row.memberId))
    await tx.delete(s.passwordResetTokens).where(and(eq(s.passwordResetTokens.memberId, row.memberId), isNull(s.passwordResetTokens.usedAt)))
    return true
  })
  if (!consumed) return jsonErr(INVALID_LINK, 400)

  // Whoever is signed in on this browser (possibly someone else) is signed out; the member signs in fresh.
  await clearSessionCookie()
  return jsonOk({ ok: true })
}
