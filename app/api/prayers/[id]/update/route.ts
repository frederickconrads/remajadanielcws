import { eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { formatDateTimeWIB } from '@/lib/format'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, parseId, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const prayerId = parseId((await params).id)
  if (prayerId === null) return jsonErr('ID tidak valid', 400)

  const body = (await req.json().catch(() => ({}))) as { text?: string; answered?: boolean }
  const text = body.text?.trim() ?? ''
  if (!text || text.length > 500) return jsonErr('Update tidak valid', 400)

  const db = getDb()
  const [row] = await db.select({ authorId: s.prayers.authorId }).from(s.prayers).where(eq(s.prayers.id, prayerId)).limit(1)
  if (!row) return jsonErr('Doa tidak ditemukan', 404)
  if (row.authorId !== auth.member.id) return jsonErr('Forbidden', 403)

  await db.transaction(async (tx) => {
    await tx.insert(s.prayerUpdates).values({ prayerId, atLabel: formatDateTimeWIB(), text })
    if (body.answered) await tx.update(s.prayers).set({ answered: true }).where(eq(s.prayers.id, prayerId))
  })

  return jsonOk(await getBootstrapPayload(auth.member))
}
