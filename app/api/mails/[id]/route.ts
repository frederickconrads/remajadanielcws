import { NextRequest } from 'next/server'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const { id } = await params
  const mailId = Number(id)
  if (!Number.isFinite(mailId)) return jsonErr('ID tidak valid', 400)

  const body = (await req.json().catch(() => ({}))) as { action?: 'open' | 'thank' }
  const db = getDb()
  const mail = db.prepare('SELECT to_id FROM mails WHERE id = ?').get(mailId) as { to_id: string } | undefined
  if (!mail) return jsonErr('Pesan tidak ditemukan', 404)
  if (mail.to_id !== auth.member.id) return jsonErr('Forbidden', 403)

  if (body.action === 'open') {
    db.prepare('UPDATE mails SET opened = 1 WHERE id = ?').run(mailId)
  } else if (body.action === 'thank') {
    db.prepare('UPDATE mails SET opened = 1, thanked = 1 WHERE id = ?').run(mailId)
  } else {
    return jsonErr('Aksi tidak valid', 400)
  }

  return jsonOk(getBootstrapPayload(auth.member))
}
