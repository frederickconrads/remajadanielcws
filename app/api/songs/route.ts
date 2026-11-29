import { eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import type { Song } from '@/lib/data'
import { getDb, schema as s } from '@/lib/server/db'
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
  const keySig = body.key?.trim() || 'C'

  if (!title || !lyrics.trim()) return jsonErr('Judul dan lirik wajib diisi', 400)
  if (title.length > 120 || artist.length > 120 || keySig.length > 8 || lyrics.length > 20_000) {
    return jsonErr('Data lagu terlalu panjang', 400)
  }

  const db = getDb()
  const values = { title, artist, type, keySig, lyrics }
  if (typeof body.id === 'number' && Number.isInteger(body.id)) {
    const updated = await db.update(s.songs).set(values).where(eq(s.songs.id, body.id)).returning({ id: s.songs.id })
    if (updated.length === 0) return jsonErr('Lagu tidak ditemukan', 404)
  } else {
    await db.insert(s.songs).values(values)
  }

  return jsonOk(await getBootstrapPayload(auth.member))
}
