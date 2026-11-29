import { NextRequest } from 'next/server'
import { findMember } from '@/lib/server/auth'
import { getDb } from '@/lib/server/db'
import { getGroupAccess, setMemberGroup } from '@/lib/server/groups'
import { jsonErr, jsonOk, parseId, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

/**
 * Add a member to the group. Body: { memberId }.
 * Staff may move anyone (from another group too); a leader may only add members who have no group yet.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response
  const groupId = parseId((await params).id)
  if (groupId === null) return jsonErr('ID tidak valid', 400)

  const access = await getGroupAccess(auth.member, groupId)
  if (!access) return jsonErr('Kelompok tidak ditemukan', 404)
  if (!access.canManage) return jsonErr('Forbidden', 403)

  const body = (await req.json().catch(() => ({}))) as { memberId?: unknown }
  const target = typeof body.memberId === 'string' ? await findMember(body.memberId) : null
  if (!target) return jsonErr('Anggota tidak ditemukan', 404)
  if (target.groupId === groupId) return jsonErr('Sudah menjadi anggota kelompok ini', 409)
  if (target.groupId !== null && !access.isStaff) {
    return jsonErr('Anggota ini sudah ada di kelompok lain. Minta pengurus untuk memindahkannya.', 400)
  }

  await getDb().transaction((tx) => setMemberGroup(tx, target.id, groupId))
  return jsonOk(await getBootstrapPayload(await findMember(auth.member.id)), 201)
}
