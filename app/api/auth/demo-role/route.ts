import { and, desc, eq, sql } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import type { Role } from '@/lib/data'
import { clearSessionCookie, findMember, isDemoModeEnabled, setSessionCookie } from '@/lib/server/auth'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

const VALID_ROLES: Role[] = ['guest', 'newcomer', 'member', 'team', 'admin', 'mentor']
const DEMO_ID = 'me'

export async function POST(req: NextRequest) {
  if (!isDemoModeEnabled()) {
    return jsonErr('Demo mode is disabled in production', 403)
  }
  const body = (await req.json().catch(() => ({}))) as { role?: Role }
  const role = body.role
  if (!role || !VALID_ROLES.includes(role)) return jsonErr('Invalid role', 400)

  if (role === 'guest') {
    await clearSessionCookie()
    return jsonOk(await getBootstrapPayload(null))
  }

  // Switch the seeded demo account 'me' to the selected role so the user keeps the demo profile context
  await getDb().transaction(async (tx) => {
    await tx.update(s.members).set({ role }).where(eq(s.members.id, DEMO_ID))
    if (role === 'newcomer') {
      const [active] = await tx.select({ id: s.attendanceSessions.id }).from(s.attendanceSessions)
        .where(eq(s.attendanceSessions.active, true)).orderBy(desc(s.attendanceSessions.id)).limit(1)
      if (active) {
        const deleted = await tx.delete(s.attendanceLogs)
          .where(and(eq(s.attendanceLogs.sessionId, active.id), eq(s.attendanceLogs.memberId, DEMO_ID)))
          .returning({ id: s.attendanceLogs.id })
        // Undo the streak bump from that check-in so repeated demo resets don't inflate it.
        if (deleted.length > 0) {
          await tx.update(s.members).set({ streak: sql`GREATEST(${s.members.streak} - 1, 0)` }).where(eq(s.members.id, DEMO_ID))
        }
      }
    }
  })

  const me = await findMember(DEMO_ID)
  if (!me) return jsonErr('Akun demo tidak ditemukan — jalankan pnpm db:seed', 500)
  await setSessionCookie(DEMO_ID)
  return jsonOk(await getBootstrapPayload(me))
}
