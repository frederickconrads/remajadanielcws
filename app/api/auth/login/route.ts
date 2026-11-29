import { eq, sql } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import type { Role } from '@/lib/data'
import { clientIp, setSessionCookie, type MemberRow } from '@/lib/server/auth'
import { verifyAgainstDummy, verifyPassword } from '@/lib/server/crypto'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, tooManyAttempts } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'
import { checkLimit, clearLimit, hitLimit, LIMITS } from '@/lib/server/rate-limit'

const INVALID = 'Email atau password salah'

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { email?: string; identifier?: string; password?: string }
  // `identifier` is accepted for older clients; only emails are valid now (display names aren't unique).
  const email = (body.email ?? body.identifier ?? '').trim().toLowerCase()
  const password = body.password ?? ''
  if (!email || !password) return jsonErr('Email dan password wajib diisi', 400)
  if (!email.includes('@')) return jsonErr('Masuk menggunakan alamat email', 400)
  if (email.length > 254 || password.length > 200) return jsonErr(INVALID, 401)

  const ip = await clientIp()
  const byEmail = LIMITS.loginEmail(email)
  const byIp = LIMITS.loginIp(ip)
  for (const limit of [byEmail, byIp]) {
    const res = await checkLimit(limit)
    if (!res.ok) return tooManyAttempts(res.retryAfterSec, 'Terlalu banyak percobaan masuk')
  }

  const [row] = await getDb().select().from(s.members).where(eq(sql`lower(${s.members.email})`, email)).limit(1)
  const valid = row ? verifyPassword(password, row.passwordHash) : verifyAgainstDummy(password)

  if (!row || !valid) {
    await Promise.all([hitLimit(byEmail.key), hitLimit(byIp?.key)])
    return jsonErr(INVALID, 401)
  }

  await clearLimit(byEmail.key)
  await setSessionCookie(row.id, row.sessionVersion)
  const me: MemberRow = {
    id: row.id, name: row.name, email: row.email, role: row.role as Role,
    avatar: row.avatar, bday: row.bday, bio: row.bio, streak: row.streak, groupId: row.groupId,
  }
  return jsonOk(await getBootstrapPayload(me))
}
