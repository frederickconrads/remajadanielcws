import { NextRequest } from 'next/server'
import type { Role } from '@/lib/data'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireStaff } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'
import type { MemberRow } from '@/lib/server/auth'

const ASSIGNABLE_ROLES: Role[] = ['newcomer', 'member', 'team', 'admin', 'mentor']

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff()
  if ('response' in auth) return auth.response

  const { id } = await params
  const body = (await req.json().catch(() => ({}))) as { role?: Role }
  const role = body.role
  if (!role || !ASSIGNABLE_ROLES.includes(role)) return jsonErr('Peran tidak valid', 400)
  if (id === auth.member.id) return jsonErr('Tidak bisa mengubah peran sendiri', 400)

  const db = getDb()
  const exists = db.prepare('SELECT 1 FROM members WHERE id = ?').get(id)
  if (!exists) return jsonErr('Anggota tidak ditemukan', 404)

  db.prepare('UPDATE members SET role = ? WHERE id = ?').run(role, id)
  const freshMe = db
    .prepare('SELECT id, name, email, role, avatar, bday, bio, streak FROM members WHERE id = ?')
    .get(auth.member.id) as MemberRow
  return jsonOk(getBootstrapPayload(freshMe))
}
