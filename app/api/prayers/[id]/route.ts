import { NextRequest } from 'next/server'
import { isStaffRole } from '@/lib/server/auth'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const { id } = await params
  const prayerId = Number(id)
  if (!Number.isFinite(prayerId)) return jsonErr('ID tidak valid', 400)

  const db = getDb()
  const row = db.prepare('SELECT author_id FROM prayers WHERE id = ?').get(prayerId) as { author_id: string } | undefined
  if (!row) return jsonErr('Doa tidak ditemukan', 404)

  if (!isStaffRole(auth.member.role) && row.author_id !== auth.member.id) {
    return jsonErr('Forbidden', 403)
  }

  db.prepare('DELETE FROM prayers WHERE id = ?').run(prayerId)
  return jsonOk(getBootstrapPayload(auth.member))
}
