import { NextRequest } from 'next/server'
import { formatDateWIB } from '@/lib/format'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireMediaEditor } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

const ytId = (s: string) =>
  s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1] ?? (/^[\w-]{11}$/.test(s.trim()) ? s.trim() : null)

export async function POST(req: NextRequest) {
  const auth = await requireMediaEditor()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { kind?: 'ppt' | 'pod' | 'vid'; title?: string; url?: string }
  const kind = body.kind
  const title = body.title?.trim() ?? ''
  const url = body.url?.trim() ?? ''

  if (!title || (kind !== 'ppt' && kind !== 'pod' && kind !== 'vid')) return jsonErr('Data media tidak valid', 400)

  const db = getDb()
  if (kind === 'ppt') {
    if (url && !/^https:\/\/\S+$/i.test(url)) return jsonErr('Link harus diawali https://', 400)
    const dateLabel = formatDateWIB()
    const slides = JSON.stringify([title, url || 'Link Google Drive', 'Terima kasih'])
    db.prepare('INSERT INTO media_items (kind, title, by_name, date_label, yt, slides_json) VALUES (?, ?, ?, ?, ?, ?)').run(
      'ppt',
      title,
      auth.member.name,
      dateLabel,
      '',
      slides,
    )
  } else {
    const id = ytId(url)
    if (!id) return jsonErr('Link YouTube tidak valid', 400)
    db.prepare('INSERT INTO media_items (kind, title, by_name, date_label, yt, slides_json) VALUES (?, ?, ?, ?, ?, ?)').run(
      kind,
      title,
      auth.member.name,
      '',
      id,
      '[]',
    )
  }

  return jsonOk(getBootstrapPayload(auth.member), 201)
}
