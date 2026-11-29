import { NextRequest } from 'next/server'
import { findMember } from '@/lib/server/auth'
import { getDb } from '@/lib/server/db'
import { getGroupAccess, setMemberGroup } from '@/lib/server/groups'
import { jsonErr, jsonOk, parseId, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

/** Remove a member from the group (staff or the group's leader). The leader can't be removed — change the leader first. */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; memberId: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response
  const { id, memberId } = await params
  const groupId = parseId(id)
  if (groupId === null) return jsonErr('ID tidak valid', 400)

  const access = await getGroupAccess(auth.member, groupId)
  if (!access) return jsonErr('Kelompok tidak ditemukan', 404)
  if (!access.canManage) return jsonErr('Forbidden', 403)

  const target = await findMember(decodeURIComponent(memberId))
  if (!target || target.groupId !== groupId) return jsonErr('Bukan anggota kelompok ini', 404)
  if (access.group.leaderId === target.id) return jsonErr('Pemimpin kelompok tidak bisa dikeluarkan. Ganti pemimpin dulu.', 400)

  await getDb().transaction((tx) => setMemberGroup(tx, target.id, null))
  return jsonOk(await getBootstrapPayload(await findMember(auth.member.id)))
}
