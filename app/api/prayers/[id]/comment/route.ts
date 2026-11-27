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

  const body = (await req.json().catch(() => ({}))) as { text?: string }
  const text = body.text?.trim() ?? ''
  if (!text || text.length > 500) return jsonErr('Komentar tidak valid', 400)

  const db = getDb()
  const exists = db.prepare('SELECT 1 FROM prayers WHERE id = ?').get(prayerId)
  if (!exists) return jsonErr('Doa tidak ditemukan', 404)

  db.prepare('INSERT INTO prayer_comments (prayer_id, author_id, author_name, text, created_at) VALUES (?, ?, ?, ?, ?)').run(
    prayerId,
    auth.member.id,
    auth.member.name,
    text,
    new Date().toISOString(),
  )
  return jsonOk(getBootstrapPayload(auth.member), 201)
}
