import { eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { findMember } from '@/lib/server/auth'
import { getDb, schema as s } from '@/lib/server/db'
import { parseGroupInput } from '@/lib/server/group-input'
import { getGroupAccess, setMemberGroup } from '@/lib/server/groups'
import { jsonErr, jsonOk, parseId, requireAuth, requireStaff } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

type Ctx = { params: Promise<{ id: string }> }

/**
 * Update a group.
 * - Staff: name, details, and `leaderId` (string = set & move them into the group, null = no leader, absent = unchanged).
 * - The group's leader: details only (description, meeting day/time/place).
 */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response
  const groupId = parseId((await params).id)
  if (groupId === null) return jsonErr('ID tidak valid', 400)

  const access = await getGroupAccess(auth.member, groupId)
  if (!access) return jsonErr('Kelompok tidak ditemukan', 404)
  if (!access.canManage) return jsonErr('Forbidden', 403)

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>
  const parsed = access.isStaff ? parseGroupInput(body, true) : parseGroupInput(body, false)
  if (!parsed.ok) return jsonErr(parsed.error, 400)

  let leaderChange: { leaderId: string | null } | null = null
  if (access.isStaff && 'leaderId' in body) {
    const leaderId = typeof body.leaderId === 'string' && body.leaderId ? body.leaderId : null
    if (leaderId && !(await findMember(leaderId))) return jsonErr('Pemimpin tidak ditemukan', 404)
    leaderChange = { leaderId }
  }

  await getDb().transaction(async (tx) => {
    await tx.update(s.smallGroups).set(parsed.value).where(eq(s.smallGroups.id, groupId))
    if (leaderChange) {
      if (leaderChange.leaderId) await setMemberGroup(tx, leaderChange.leaderId, groupId)
      await tx.update(s.smallGroups).set({ leaderId: leaderChange.leaderId }).where(eq(s.smallGroups.id, groupId))
    }
  })

  return jsonOk(await getBootstrapPayload(await findMember(auth.member.id)))
}

/**
 * Staff: delete a group. Members become group-less; the group's announcements, meetings and
 * group-only prayers are deleted (never re-exposed to the whole community).
 */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const auth = await requireStaff()
  if ('response' in auth) return auth.response
  const groupId = parseId((await params).id)
  if (groupId === null) return jsonErr('ID tidak valid', 400)

  const deleted = await getDb().delete(s.smallGroups).where(eq(s.smallGroups.id, groupId)).returning({ id: s.smallGroups.id })
  if (deleted.length === 0) return jsonErr('Kelompok tidak ditemukan', 404)
  return jsonOk(await getBootstrapPayload(await findMember(auth.member.id)))
}
