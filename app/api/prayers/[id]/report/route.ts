import { NextRequest } from 'next/server'
import { getDb, schema as s } from '@/lib/server/db'
import { findVisiblePrayer } from '@/lib/server/groups'
import { jsonErr, jsonOk, parseId, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const prayerId = parseId((await params).id)
  if (prayerId === null) return jsonErr('ID tidak valid', 400)

  const body = (await req.json().catch(() => ({}))) as { reason?: string }
  const reason = (body.reason?.trim() || 'Perlu peninjauan pengurus').slice(0, 300)

  const db = getDb()
  // Group-only prayers are invisible (404) to non-members of that group
  if (!(await findVisiblePrayer(auth.member, prayerId))) return jsonErr('Doa tidak ditemukan', 404)

  // Unique (prayer_id, reporter_id): one report per user per prayer.
  const inserted = await db
    .insert(s.prayerReports)
    .values({ prayerId, reporterId: auth.member.id, reason })
    .onConflictDoNothing()
    .returning({ id: s.prayerReports.id })
  if (inserted.length === 0) return jsonErr('Kamu sudah melaporkan permohonan ini', 409)

  return jsonOk(await getBootstrapPayload(auth.member), 201)
}
