import { and, eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { getDb, schema as s } from '@/lib/server/db'
import { findVisiblePrayer } from '@/lib/server/groups'
import { jsonErr, jsonOk, parseId, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const prayerId = parseId((await params).id)
  if (prayerId === null) return jsonErr('ID tidak valid', 400)

  const db = getDb()
  // Group-only prayers are invisible (404) to non-members of that group
  if (!(await findVisiblePrayer(auth.member, prayerId))) return jsonErr('Doa tidak ditemukan', 404)

  // Toggle: remove if present, otherwise add.
  const removed = await db
    .delete(s.prayerPrays)
    .where(and(eq(s.prayerPrays.prayerId, prayerId), eq(s.prayerPrays.memberId, auth.member.id)))
    .returning({ id: s.prayerPrays.prayerId })
  if (removed.length === 0) {
    await db.insert(s.prayerPrays).values({ prayerId, memberId: auth.member.id }).onConflictDoNothing()
  }

  return jsonOk(await getBootstrapPayload(auth.member))
}
