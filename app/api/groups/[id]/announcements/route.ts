import { NextRequest } from 'next/server'
import { getDb, schema as s } from '@/lib/server/db'
import { parseAnnouncement } from '@/lib/server/group-input'
import { getGroupAccess } from '@/lib/server/groups'
import { jsonErr, jsonOk, parseId, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

/** Post an announcement to the group (staff or the group's leader). Body: { text }. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response
  const groupId = parseId((await params).id)
  if (groupId === null) return jsonErr('ID tidak valid', 400)

  const access = await getGroupAccess(auth.member, groupId)
  if (!access) return jsonErr('Kelompok tidak ditemukan', 404)
  if (!access.canManage) return jsonErr('Forbidden', 403)

  const parsed = parseAnnouncement(await req.json().catch(() => ({})))
  if (!parsed.ok) return jsonErr(parsed.error, 400)

  await getDb().insert(s.groupAnnouncements).values({ groupId, authorId: auth.member.id, text: parsed.value })
  return jsonOk(await getBootstrapPayload(auth.member), 201)
}
