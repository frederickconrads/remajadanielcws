import { eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { isStaffRole } from '@/lib/server/auth'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, parseId, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const prayerId = parseId((await params).id)
  if (prayerId === null) return jsonErr('ID tidak valid', 400)

  const db = getDb()
  const [row] = await db.select({ authorId: s.prayers.authorId }).from(s.prayers).where(eq(s.prayers.id, prayerId)).limit(1)
  if (!row) return jsonErr('Doa tidak ditemukan', 404)

  if (!isStaffRole(auth.member.role) && row.authorId !== auth.member.id) {
    return jsonErr('Forbidden', 403)
  }

  await db.delete(s.prayers).where(eq(s.prayers.id, prayerId))
  return jsonOk(await getBootstrapPayload(auth.member))
}
