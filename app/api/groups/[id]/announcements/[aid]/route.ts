import { and, eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { getDb, schema as s } from '@/lib/server/db'
import { getGroupAccess } from '@/lib/server/groups'
import { jsonErr, jsonOk, parseId, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

/** Delete an announcement (staff or the group's leader). */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; aid: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response
  const { id, aid } = await params
  const groupId = parseId(id)
  const annId = parseId(aid)
  if (groupId === null || annId === null) return jsonErr('ID tidak valid', 400)

  const access = await getGroupAccess(auth.member, groupId)
  if (!access) return jsonErr('Kelompok tidak ditemukan', 404)
  if (!access.canManage) return jsonErr('Forbidden', 403)

  const deleted = await getDb()
    .delete(s.groupAnnouncements)
    .where(and(eq(s.groupAnnouncements.id, annId), eq(s.groupAnnouncements.groupId, groupId)))
    .returning({ id: s.groupAnnouncements.id })
  if (deleted.length === 0) return jsonErr('Pengumuman tidak ditemukan', 404)
  return jsonOk(await getBootstrapPayload(auth.member))
}
