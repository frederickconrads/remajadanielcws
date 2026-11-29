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

  const body = (await req.json().catch(() => ({}))) as { text?: string }
  const text = body.text?.trim() ?? ''
  if (!text || text.length > 500) return jsonErr('Komentar tidak valid', 400)

  const db = getDb()
  // Group-only prayers are invisible (404) to non-members of that group
  if (!(await findVisiblePrayer(auth.member, prayerId))) return jsonErr('Doa tidak ditemukan', 404)

  await db.insert(s.prayerComments).values({ prayerId, authorId: auth.member.id, authorName: auth.member.name, text })
  return jsonOk(await getBootstrapPayload(auth.member), 201)
}
