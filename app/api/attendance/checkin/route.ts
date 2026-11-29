import { desc, eq, max } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { findMember, isDemoModeEnabled } from '@/lib/server/auth'
import { getDb, schema as s } from '@/lib/server/db'
import { isUniqueViolation, jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'
import { nextStreak } from '@/lib/server/streak'

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { qrToken?: string; pin?: string; simulate?: boolean }
  const db = getDb()
  const [sess] = await db
    .select()
    .from(s.attendanceSessions)
    .where(eq(s.attendanceSessions.active, true))
    .orderBy(desc(s.attendanceSessions.id))
    .limit(1)

  if (!sess) return jsonErr('Belum ada sesi absensi aktif', 404)
  if (sess.expiresAt.getTime() <= Date.now()) return jsonErr('Sesi absensi sudah berakhir', 410)

  const allowSim = Boolean(body.simulate) && isDemoModeEnabled()
  const qrMatch = typeof body.qrToken === 'string' && body.qrToken.trim().toUpperCase() === sess.qrToken.toUpperCase()
  const pinMatch = typeof body.pin === 'string' && body.pin.trim() === sess.pin

  if (!allowSim && !qrMatch && !pinMatch) {
    return jsonErr(body.pin ? 'PIN salah atau kedaluwarsa' : 'Kode QR tidak valid', 400)
  }

  const wasNewcomer = auth.member.role === 'newcomer'
  const memberId = auth.member.id

  try {
    await db.transaction(async (tx) => {
      const [last] = await tx.select({ at: max(s.attendanceLogs.checkedInAt) }).from(s.attendanceLogs).where(eq(s.attendanceLogs.memberId, memberId))
      // Unique (session_id, member_id) makes a double check-in fail here and roll back.
      await tx.insert(s.attendanceLogs).values({ sessionId: sess.id, memberId })
      const [me] = await tx.select({ streak: s.members.streak, role: s.members.role }).from(s.members).where(eq(s.members.id, memberId)).for('update')
      const streak = nextStreak(me.streak, last?.at ? last.at.toISOString() : null)
      await tx.update(s.members).set({ streak, role: me.role === 'newcomer' ? 'member' : me.role }).where(eq(s.members.id, memberId))
    })
  } catch (e) {
    if (isUniqueViolation(e)) return jsonErr('Kamu sudah check-in pada sesi ini', 409)
    throw e
  }

  return jsonOk({ promoted: wasNewcomer, bootstrap: await getBootstrapPayload(await findMember(memberId)) })
}
