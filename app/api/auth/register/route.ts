import { randomBytes } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { clientIp, findMember, setSessionCookie } from '@/lib/server/auth'
import { hashPassword } from '@/lib/server/crypto'
import { getDb, schema as s } from '@/lib/server/db'
import { isUniqueViolation, jsonErr, jsonOk, tooManyAttempts } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'
import { checkLimit, hitLimit, LIMITS } from '@/lib/server/rate-limit'

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    name?: string
    email?: string
    password?: string
    bday?: string
  }
  const name = body.name?.trim() ?? ''
  const email = body.email?.trim().toLowerCase() ?? ''
  const password = body.password ?? ''
  const bday = /^\d{2}-\d{2}$/.test(body.bday?.trim() ?? '') ? body.bday!.trim() : '01-01'

  if (name.length < 2 || name.length > 60) return jsonErr('Nama harus 2–60 karakter', 400)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return jsonErr('Email tidak valid', 400)
  if (password.length < 6 || password.length > 200) return jsonErr('Password minimal 6 karakter', 400)

  // Limits account creation per IP (spam/bot sign-ups); counted only when an account is actually created.
  const limit = LIMITS.register(await clientIp())
  const allowed = await checkLimit(limit)
  if (!allowed.ok) return tooManyAttempts(allowed.retryAfterSec, 'Terlalu banyak pendaftaran dari jaringan ini')

  const db = getDb()
  const [exists] = await db.select({ id: s.members.id }).from(s.members).where(eq(sql`lower(${s.members.email})`, email)).limit(1)
  if (exists) return jsonErr('Email sudah terdaftar', 409)

  const id = `u_${randomBytes(5).toString('hex')}`
  try {
    await db.transaction(async (tx) => {
      await tx.insert(s.members).values({
        id, name, email, passwordHash: hashPassword(password), role: 'newcomer',
        avatar: Math.floor(Math.random() * 12), bday, bio: 'Pendatang baru di Remda!',
      })
      await tx.insert(s.gameScores).values({ memberId: id })
    })
  } catch (e) {
    // Unique index on lower(email) catches a concurrent duplicate registration
    if (isUniqueViolation(e)) {
      return jsonErr('Email sudah terdaftar', 409)
    }
    throw e
  }

  await hitLimit(limit?.key)
  await setSessionCookie(id, 0)
  return jsonOk(await getBootstrapPayload(await findMember(id)), 201)
}
