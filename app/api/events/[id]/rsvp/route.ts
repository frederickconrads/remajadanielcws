import { NextRequest } from 'next/server'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const { id } = await params
  const eventId = Number(id)
  if (!Number.isFinite(eventId)) return jsonErr('ID tidak valid', 400)

  const db = getDb()
  const exists = db.prepare('SELECT 1 FROM events WHERE id = ?').get(eventId)
  if (!exists) return jsonErr('Acara tidak ditemukan', 404)

  const rsvp = db.prepare('SELECT 1 FROM event_rsvps WHERE event_id = ? AND member_id = ?').get(eventId, auth.member.id)
  if (rsvp) {
    db.prepare('DELETE FROM event_rsvps WHERE event_id = ? AND member_id = ?').run(eventId, auth.member.id)
  } else {
    db.prepare('INSERT INTO event_rsvps (event_id, member_id) VALUES (?, ?)').run(eventId, auth.member.id)
  }

  return jsonOk(getBootstrapPayload(auth.member))
}
