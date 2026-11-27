import { NextRequest } from 'next/server'
import { PRAYER_CATS, type Prayer } from '@/lib/data'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { text?: string; cat?: Prayer['cat']; anon?: boolean }
  const text = body.text?.trim() ?? ''
  const cat = body.cat
  if (!text || text.length > 1000) return jsonErr('Teks doa tidak valid', 400)
  if (!cat || !PRAYER_CATS.includes(cat)) return jsonErr('Kategori tidak valid', 400)

  const db = getDb()
  db.prepare(
    'INSERT INTO prayers (author_id, anon, cat, text, time_label, base_prays, answered, created_at) VALUES (?, ?, ?, ?, ?, 0, 0, ?)',
  ).run(auth.member.id, body.anon ? 1 : 0, cat, text, 'Baru saja', new Date().toISOString())

  return jsonOk(getBootstrapPayload(auth.member), 201)
}
