import { randomBytes } from 'node:crypto'
import { NextRequest } from 'next/server'
import { setSessionCookie } from '@/lib/server/auth'
import { hashPassword } from '@/lib/server/crypto'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'
import type { MemberRow } from '@/lib/server/auth'

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    name?: string
    email?: string
    password?: string
    bday?: string
  }
  const name = body.name?.trim() ?? ''
  const email = body.email?.trim().toLowerCase() ?? ''
  const password = body.password ?? ''
  const bday = /^\d{2}-\d{2}$/.test(body.bday?.trim() ?? '') ? body.bday!.trim() : '01-01'

  if (name.length < 2) return jsonErr('Nama minimal 2 karakter', 400)
  if (!email.includes('@')) return jsonErr('Email tidak valid', 400)
  if (password.length < 6) return jsonErr('Password minimal 6 karakter', 400)

  const db = getDb()
  const exists = db.prepare('SELECT 1 FROM members WHERE lower(email) = ?').get(email)
  if (exists) return jsonErr('Email sudah terdaftar', 409)

  const id = `u_${randomBytes(5).toString('hex')}`
  const now = new Date().toISOString()
  db.prepare(
    'INSERT INTO members (id, name, email, password_hash, role, avatar, bday, bio, streak, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(id, name, email, hashPassword(password), 'newcomer', Math.floor(Math.random() * 12), bday, 'Pendatang baru di Remda!', 0, now)
  db.prepare('INSERT INTO game_scores (member_id, trivia, scramble, guess) VALUES (?, 0, 0, 0)').run(id)

  await setSessionCookie(id)
  const me = db
    .prepare('SELECT id, name, email, role, avatar, bday, bio, streak FROM members WHERE id = ?')
    .get(id) as MemberRow
  return jsonOk(getBootstrapPayload(me), 201)
}
