import { NextRequest } from 'next/server'
import { generatePin, generateQrToken } from '@/lib/server/crypto'
import { getDb } from '@/lib/server/db'
import { jsonOk, requireStaff } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest) {
  const auth = await requireStaff()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { title?: string; hoursValid?: number }
  const title = body.title?.trim() || 'Ibadah Remda Minggu'
  const hours = typeof body.hoursValid === 'number' && body.hoursValid > 0 && body.hoursValid <= 24 ? body.hoursValid : 3
  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()

  const db = getDb()
  db.prepare('UPDATE attendance_sessions SET active = 0 WHERE active = 1').run()
  db.prepare(
    'INSERT INTO attendance_sessions (title, qr_token, pin, expires_at, created_by, active) VALUES (?, ?, ?, ?, ?, 1)',
  ).run(title, generateQrToken(), generatePin(), expiresAt, auth.member.id)

  return jsonOk(getBootstrapPayload(auth.member), 201)
}
