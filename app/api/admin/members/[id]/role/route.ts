import { eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import type { Role } from '@/lib/data'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, requireStaff } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

const ASSIGNABLE_ROLES: Role[] = ['newcomer', 'member', 'team', 'admin', 'mentor']

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff()
  if ('response' in auth) return auth.response

  const { id } = await params
  const body = (await req.json().catch(() => ({}))) as { role?: Role }
  const role = body.role
  if (!role || !ASSIGNABLE_ROLES.includes(role)) return jsonErr('Peran tidak valid', 400)
  if (id === auth.member.id) return jsonErr('Tidak bisa mengubah peran sendiri', 400)

  const updated = await getDb().update(s.members).set({ role }).where(eq(s.members.id, id)).returning({ id: s.members.id })
  if (updated.length === 0) return jsonErr('Anggota tidak ditemukan', 404)

  return jsonOk(await getBootstrapPayload(auth.member))
}
