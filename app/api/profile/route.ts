import { NextRequest } from 'next/server'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'
import type { MemberRow } from '@/lib/server/auth'

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { name?: string; bio?: string; avatar?: number }
  const name = typeof body.name === 'string' ? body.name.trim() : auth.member.name
  const bio = typeof body.bio === 'string' ? body.bio.slice(0, 300) : auth.member.bio
  const avatar = typeof body.avatar === 'number' && body.avatar >= 0 && body.avatar < 12 ? Math.floor(body.avatar) : auth.member.avatar

  if (name.length < 1 || name.length > 60) return jsonErr('Nama tidak valid', 400)

  const db = getDb()
  db.prepare('UPDATE members SET name = ?, bio = ?, avatar = ? WHERE id = ?').run(name, bio, avatar, auth.member.id)
  const updated = db
    .prepare('SELECT id, name, email, role, avatar, bday, bio, streak FROM members WHERE id = ?')
    .get(auth.member.id) as MemberRow
  return jsonOk(getBootstrapPayload(updated))
}
