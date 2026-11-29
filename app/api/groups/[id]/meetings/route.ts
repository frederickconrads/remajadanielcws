import { and, eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { getDb, schema as s } from '@/lib/server/db'
import { parseMeetingInput } from '@/lib/server/group-input'
import { getGroupAccess } from '@/lib/server/groups'
import { jsonErr, jsonOk, parseId, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

/**
 * Record a group meeting with its attendance (staff or the group's leader).
 * Body: { heldOn: "YYYY-MM-DD", note?, attendeeIds: string[] }. Recording the same day again replaces it.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response
  const groupId = parseId((await params).id)
  if (groupId === null) return jsonErr('ID tidak valid', 400)

  const access = await getGroupAccess(auth.member, groupId)
  if (!access) return jsonErr('Kelompok tidak ditemukan', 404)
  if (!access.canManage) return jsonErr('Forbidden', 403)

  const parsed = parseMeetingInput(await req.json().catch(() => ({})))
  if (!parsed.ok) return jsonErr(parsed.error, 400)
  const { heldOn, note, attendeeIds } = parsed.value

  const db = getDb()
  const groupMembers = new Set(
    (await db.select({ id: s.members.id }).from(s.members).where(eq(s.members.groupId, groupId))).map((m) => m.id),
  )
  if (attendeeIds.some((m) => !groupMembers.has(m))) return jsonErr('Daftar hadir berisi orang di luar kelompok', 400)

  const created = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: s.groupMeetings.id })
      .from(s.groupMeetings)
      .where(and(eq(s.groupMeetings.groupId, groupId), eq(s.groupMeetings.heldOn, heldOn)))
      .limit(1)
    let meetingId: number
    if (existing) {
      meetingId = existing.id
      await tx.update(s.groupMeetings).set({ note }).where(eq(s.groupMeetings.id, meetingId))
      await tx.delete(s.groupAttendance).where(eq(s.groupAttendance.meetingId, meetingId))
    } else {
      const [row] = await tx.insert(s.groupMeetings).values({ groupId, heldOn, note, createdBy: auth.member.id }).returning({ id: s.groupMeetings.id })
      meetingId = row.id
    }
    if (attendeeIds.length) {
      await tx.insert(s.groupAttendance).values(attendeeIds.map((memberId) => ({ meetingId, memberId })))
    }
    return !existing
  })

  return jsonOk(await getBootstrapPayload(auth.member), created ? 201 : 200)
}
