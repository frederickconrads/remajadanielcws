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

  const body = (await req.json().catch(() => ({}))) as { reason?: string }
  const reason = body.reason?.trim() || 'Perlu peninjauan pengurus'

  const db = getDb()
  const exists = db.prepare('SELECT 1 FROM prayers WHERE id = ?').get(prayerId)
  if (!exists) return jsonErr('Doa tidak ditemukan', 404)

  const already = db.prepare('SELECT 1 FROM prayer_reports WHERE prayer_id = ? AND reporter_id = ?').get(prayerId, auth.member.id)
  if (already) return jsonErr('Kamu sudah melaporkan permohonan ini', 409)

  db.prepare('INSERT INTO prayer_reports (prayer_id, reporter_id, reason, created_at) VALUES (?, ?, ?, ?)').run(
    prayerId,
    auth.member.id,
    reason.slice(0, 300),
    new Date().toISOString(),
  )
  return jsonOk(getBootstrapPayload(auth.member), 201)
}
