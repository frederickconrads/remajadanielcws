import { NextRequest } from 'next/server'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const { id } = await params
  const prayerId = Number(id)
  if (!Number.isFinite(prayerId)) return jsonErr('ID tidak valid', 400)

  const db = getDb()
  const exists = db.prepare('SELECT 1 FROM prayers WHERE id = ?').get(prayerId)
  if (!exists) return jsonErr('Doa tidak ditemukan', 404)

  const prayed = db.prepare('SELECT 1 FROM prayer_prays WHERE prayer_id = ? AND member_id = ?').get(prayerId, auth.member.id)
  if (prayed) {
    db.prepare('DELETE FROM prayer_prays WHERE prayer_id = ? AND member_id = ?').run(prayerId, auth.member.id)
  } else {
    db.prepare('INSERT INTO prayer_prays (prayer_id, member_id) VALUES (?, ?)').run(prayerId, auth.member.id)
  }

  return jsonOk(getBootstrapPayload(auth.member))
}
