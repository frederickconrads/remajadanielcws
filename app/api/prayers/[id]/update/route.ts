import { NextRequest } from 'next/server'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const { id } = await params
  const prayerId = Number(id)
  if (!Number.isFinite(prayerId)) return jsonErr('ID tidak valid', 400)

  const body = (await req.json().catch(() => ({}))) as { text?: string; answered?: boolean }
  const text = body.text?.trim() ?? ''
  if (!text || text.length > 500) return jsonErr('Update tidak valid', 400)

  const db = getDb()
  const row = db.prepare('SELECT author_id FROM prayers WHERE id = ?').get(prayerId) as { author_id: string } | undefined
  if (!row) return jsonErr('Doa tidak ditemukan', 404)
  if (row.author_id !== auth.member.id) return jsonErr('Forbidden', 403)

  const at = new Date().toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  db.prepare('INSERT INTO prayer_updates (prayer_id, at_label, text) VALUES (?, ?, ?)').run(prayerId, at, text)
  if (body.answered) {
    db.prepare('UPDATE prayers SET answered = 1 WHERE id = ?').run(prayerId)
  }

  return jsonOk(getBootstrapPayload(auth.member))
}
