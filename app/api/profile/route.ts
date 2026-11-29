import { eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { findMember } from '@/lib/server/auth'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { name?: string; bio?: string; avatar?: number }
  const name = typeof body.name === 'string' ? body.name.trim() : auth.member.name
  const bio = typeof body.bio === 'string' ? body.bio.slice(0, 300) : auth.member.bio
  const avatar =
    typeof body.avatar === 'number' && Number.isInteger(body.avatar) && body.avatar >= 0 && body.avatar < 12
      ? body.avatar
      : auth.member.avatar

  if (name.length < 1 || name.length > 60) return jsonErr('Nama tidak valid', 400)

  await getDb().update(s.members).set({ name, bio, avatar }).where(eq(s.members.id, auth.member.id))
  return jsonOk(await getBootstrapPayload(await findMember(auth.member.id)))
}
