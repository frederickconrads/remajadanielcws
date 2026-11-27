import { NextRequest } from 'next/server'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { toId?: string; text?: string }
  const toId = body.toId?.trim() ?? ''
  const text = body.text?.trim() ?? ''
  if (!toId || !text || text.length > 500) return jsonErr('Data pesan tidak valid', 400)
  if (toId === auth.member.id) return jsonErr('Tidak bisa mengirim ke diri sendiri', 400)

  const db = getDb()
  const target = db.prepare('SELECT id FROM members WHERE id = ?').get(toId)
  if (!target) return jsonErr('Penerima tidak ditemukan', 404)

  db.prepare('INSERT INTO mails (from_id, from_name, to_id, text, opened, thanked, created_at) VALUES (?, ?, ?, ?, 0, 0, ?)').run(
    auth.member.id,
    auth.member.name,
    toId,
    text,
    new Date().toISOString(),
  )

  return jsonOk(getBootstrapPayload(auth.member), 201)
}
