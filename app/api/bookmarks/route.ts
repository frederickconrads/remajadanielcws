import { NextRequest } from 'next/server'
import { VERSES } from '@/lib/data'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { verseIdx?: number }
  const idx = body.verseIdx
  if (typeof idx !== 'number' || !Number.isInteger(idx) || idx < 0 || idx >= VERSES.length) return jsonErr('Indeks ayat tidak valid', 400)

  const db = getDb()
  const exists = db.prepare('SELECT 1 FROM bookmarks WHERE member_id = ? AND verse_idx = ?').get(auth.member.id, idx)
  if (exists) {
    db.prepare('DELETE FROM bookmarks WHERE member_id = ? AND verse_idx = ?').run(auth.member.id, idx)
  } else {
    db.prepare('INSERT INTO bookmarks (member_id, verse_idx) VALUES (?, ?)').run(auth.member.id, idx)
  }

  return jsonOk({ added: !exists, bootstrap: getBootstrapPayload(auth.member) })
}
