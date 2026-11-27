import { NextRequest } from 'next/server'
import { isDemoModeEnabled, type MemberRow } from '@/lib/server/auth'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { qrToken?: string; pin?: string; simulate?: boolean }
  const db = getDb()
  const sess = db
    .prepare('SELECT id, qr_token, pin, expires_at FROM attendance_sessions WHERE active = 1 ORDER BY id DESC LIMIT 1')
    .get() as { id: number; qr_token: string; pin: string; expires_at: string } | undefined

  if (!sess) return jsonErr('Belum ada sesi absensi aktif', 404)
  if (new Date(sess.expires_at).getTime() <= Date.now()) {
    return jsonErr('Sesi absensi sudah berakhir', 410)
  }

  const allowSim = Boolean(body.simulate) && isDemoModeEnabled()
  const qrMatch = typeof body.qrToken === 'string' && body.qrToken.trim().toUpperCase() === sess.qr_token.toUpperCase()
  const pinMatch = typeof body.pin === 'string' && body.pin.trim() === sess.pin

  if (!allowSim && !qrMatch && !pinMatch) {
    return jsonErr(body.pin ? 'PIN salah atau kedaluwarsa' : 'Kode QR tidak valid', 400)
  }

  const already = db
    .prepare('SELECT 1 FROM attendance_logs WHERE session_id = ? AND member_id = ?')
    .get(sess.id, auth.member.id)
  if (already) return jsonErr('Kamu sudah check-in pada sesi ini', 409)

  const wasNewcomer = auth.member.role === 'newcomer'
  const nextRole = wasNewcomer ? 'member' : auth.member.role
  const now = new Date().toISOString()

  db.prepare('INSERT INTO attendance_logs (session_id, member_id, checked_in_at) VALUES (?, ?, ?)').run(
    sess.id,
    auth.member.id,
    now,
  )
  db.prepare('UPDATE members SET streak = streak + 1, role = ? WHERE id = ?').run(nextRole, auth.member.id)

  const updated = db
    .prepare('SELECT id, name, email, role, avatar, bday, bio, streak FROM members WHERE id = ?')
    .get(auth.member.id) as MemberRow

  return jsonOk({ promoted: wasNewcomer, bootstrap: getBootstrapPayload(updated) })
}
