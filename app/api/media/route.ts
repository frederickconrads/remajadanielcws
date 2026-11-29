import { NextRequest } from 'next/server'
import { formatDateWIB } from '@/lib/format'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, requireMediaEditor } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

const ytId = (raw: string) =>
  raw.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1] ?? (/^[\w-]{11}$/.test(raw.trim()) ? raw.trim() : null)

export async function POST(req: NextRequest) {
  const auth = await requireMediaEditor()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { kind?: 'ppt' | 'pod' | 'vid'; title?: string; url?: string }
  const kind = body.kind
  const title = body.title?.trim() ?? ''
  const url = body.url?.trim() ?? ''

  if (!title || title.length > 160 || (kind !== 'ppt' && kind !== 'pod' && kind !== 'vid')) return jsonErr('Data media tidak valid', 400)
  if (url.length > 2000) return jsonErr('Link terlalu panjang', 400)

  const db = getDb()
  if (kind === 'ppt') {
    if (url && !/^https:\/\/\S+$/i.test(url)) return jsonErr('Link harus diawali https://', 400)
    await db.insert(s.mediaItems).values({
      kind: 'ppt',
      title,
      byName: auth.member.name,
      dateLabel: formatDateWIB(),
      slides: [title, url || 'Link Google Drive', 'Terima kasih'],
    })
  } else {
    const id = ytId(url)
    if (!id) return jsonErr('Link YouTube tidak valid', 400)
    await db.insert(s.mediaItems).values({ kind, title, byName: auth.member.name, yt: id })
  }

  return jsonOk(await getBootstrapPayload(auth.member), 201)
}
