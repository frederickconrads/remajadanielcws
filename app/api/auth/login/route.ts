import { NextRequest } from 'next/server'
import { setSessionCookie } from '@/lib/server/auth'
import { verifyPassword } from '@/lib/server/crypto'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'
import type { MemberRow } from '@/lib/server/auth'

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { identifier?: string; password?: string }
  const identifier = body.identifier?.trim().toLowerCase() ?? ''
  const password = body.password ?? ''
  if (!identifier || !password) return jsonErr('Email/nama dan password wajib diisi', 400)

  const db = getDb()
  const row = db
    .prepare('SELECT id, name, email, password_hash, role, avatar, bday, bio, streak FROM members WHERE lower(email) = ? OR lower(name) = ?')
    .get(identifier, identifier) as (MemberRow & { password_hash: string }) | undefined

  if (!row || !verifyPassword(password, row.password_hash)) {
    return jsonErr('Email/nama atau password salah', 401)
  }

  await setSessionCookie(row.id)
  const { password_hash: _, ...me } = row
  return jsonOk(getBootstrapPayload(me))
}
