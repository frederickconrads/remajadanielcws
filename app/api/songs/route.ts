import { NextRequest } from 'next/server'
import type { Song } from '@/lib/data'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireMediaEditor } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest) {
  const auth = await requireMediaEditor()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as Partial<Song>
  const title = body.title?.trim() ?? ''
  const lyrics = body.lyrics ?? ''
  const artist = body.artist?.trim() || 'Remda'
  const type = body.type === 'praise' ? 'praise' : 'worship'
  const key = body.key?.trim() || 'C'

  if (!title || !lyrics.trim()) return jsonErr('Judul dan lirik wajib diisi', 400)

  const db = getDb()
  if (typeof body.id === 'number' && Number.isFinite(body.id)) {
    const exists = db.prepare('SELECT 1 FROM songs WHERE id = ?').get(body.id)
    if (!exists) return jsonErr('Lagu tidak ditemukan', 404)
    db.prepare('UPDATE songs SET title = ?, artist = ?, type = ?, key_sig = ?, lyrics = ? WHERE id = ?').run(
      title,
      artist,
      type,
      key,
      lyrics,
      body.id,
    )
  } else {
    db.prepare('INSERT INTO songs (title, artist, type, key_sig, lyrics) VALUES (?, ?, ?, ?, ?)').run(
      title,
      artist,
      type,
      key,
      lyrics,
    )
  }

  return jsonOk(getBootstrapPayload(auth.member))
}
