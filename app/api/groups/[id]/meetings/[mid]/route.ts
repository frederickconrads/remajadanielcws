import { and, eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { getDb, schema as s } from '@/lib/server/db'
import { getGroupAccess } from '@/lib/server/groups'
import { jsonErr, jsonOk, parseId, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

/** Delete a meeting record and its attendance (staff or the group's leader). */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; mid: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response
  const { id, mid } = await params
  const groupId = parseId(id)
  const meetingId = parseId(mid)
  if (groupId === null || meetingId === null) return jsonErr('ID tidak valid', 400)

  const access = await getGroupAccess(auth.member, groupId)
  if (!access) return jsonErr('Kelompok tidak ditemukan', 404)
  if (!access.canManage) return jsonErr('Forbidden', 403)

  const deleted = await getDb()
    .delete(s.groupMeetings)
    .where(and(eq(s.groupMeetings.id, meetingId), eq(s.groupMeetings.groupId, groupId)))
    .returning({ id: s.groupMeetings.id })
  if (deleted.length === 0) return jsonErr('Pertemuan tidak ditemukan', 404)
  return jsonOk(await getBootstrapPayload(auth.member))
}
