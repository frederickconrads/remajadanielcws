import { and, count, eq, gte, lt, min, sql } from 'drizzle-orm'
import { getDb, schema as s } from './db'

/**
 * Sliding-window limiter backed by Postgres (`auth_attempts`), so it holds across serverless instances
 * without an extra service. Meant for low-volume auth endpoints, not general API traffic.
 *
 * Usage: `check` before doing the work, `hit` to record an attempt (e.g. only failures), `clear` on success.
 */
export type Limit = { key: string; max: number; windowMs: number }

export async function checkLimit(limit: Limit | null): Promise<{ ok: true } | { ok: false; retryAfterSec: number }> {
  if (!limit) return { ok: true }
  const { key, max, windowMs } = limit
  const db = getDb()
  const since = new Date(Date.now() - windowMs)
  const [row] = await db
    .select({ n: count(), oldest: min(s.authAttempts.createdAt) })
    .from(s.authAttempts)
    .where(and(eq(s.authAttempts.key, key), gte(s.authAttempts.createdAt, since)))
  if (row.n < max) return { ok: true }
  const oldest = row.oldest ? row.oldest.getTime() : Date.now()
  return { ok: false, retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - Date.now()) / 1000)) }
}

export async function hitLimit(key: string | undefined): Promise<void> {
  if (!key) return
  const db = getDb()
  await db.insert(s.authAttempts).values({ key })
  // Opportunistic pruning keeps the table small without a scheduled job.
  if (Math.random() < 0.05) {
    await db.delete(s.authAttempts).where(lt(s.authAttempts.createdAt, sql`now() - interval '1 day'`))
  }
}

export async function clearLimit(key: string): Promise<void> {
  await getDb().delete(s.authAttempts).where(eq(s.authAttempts.key, key))
}

const MIN = 60_000
export const LIMITS = {
  /** Failed logins for one email (stops password guessing on an account). */
  loginEmail: (email: string): Limit => ({ key: `login:email:${email}`, max: 5, windowMs: 15 * MIN }),
  /** Failed logins from one IP (stops spraying many accounts). */
  // IP-based limits return null when the IP is unknown (see clientIp) and are then skipped.
  loginIp: (ip: string | null): Limit | null => (ip ? { key: `login:ip:${ip}`, max: 30, windowMs: 15 * MIN } : null),
  register: (ip: string | null): Limit | null => (ip ? { key: `register:ip:${ip}`, max: 5, windowMs: 60 * MIN } : null),
  resetSubmit: (ip: string | null): Limit | null => (ip ? { key: `reset:ip:${ip}`, max: 10, windowMs: 15 * MIN } : null),
  passwordChange: (memberId: string): Limit => ({ key: `pwchange:${memberId}`, max: 5, windowMs: 15 * MIN }),
}
