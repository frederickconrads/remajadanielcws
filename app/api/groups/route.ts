import { eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { findMember } from '@/lib/server/auth'
import { getDb, schema as s } from '@/lib/server/db'
import { parseGroupInput } from '@/lib/server/group-input'
import { setMemberGroup } from '@/lib/server/groups'
import { jsonErr, jsonOk, requireStaff } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

/**
 * Staff: create a small group. Body: { name, description?, meetingDay?, meetingTime?, meetingPlace?, leaderId? }.
 * A leader is moved into the new group (one group per member).
 */
export async function POST(req: NextRequest) {
  const auth = await requireStaff()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>
  const parsed = parseGroupInput(body, true)
  if (!parsed.ok) return jsonErr(parsed.error, 400)

  const leaderId = typeof body.leaderId === 'string' && body.leaderId ? body.leaderId : null
  const db = getDb()
  if (leaderId && !(await findMember(leaderId))) return jsonErr('Pemimpin tidak ditemukan', 404)

  await db.transaction(async (tx) => {
    const [group] = await tx.insert(s.smallGroups).values(parsed.value).returning({ id: s.smallGroups.id })
    if (leaderId) {
      await setMemberGroup(tx, leaderId, group.id)
      await tx.update(s.smallGroups).set({ leaderId }).where(eq(s.smallGroups.id, group.id))
    }
  })

  return jsonOk(await getBootstrapPayload(await findMember(auth.member.id)), 201)
}
