import { NextRequest } from 'next/server'
import { PRAYER_CATS, type Prayer } from '@/lib/data'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { text?: string; cat?: Prayer['cat']; anon?: boolean; scope?: 'all' | 'group' }
  const text = body.text?.trim() ?? ''
  const cat = body.cat
  if (!text || text.length > 1000) return jsonErr('Teks doa tidak valid', 400)
  if (!cat || !PRAYER_CATS.includes(cat)) return jsonErr('Kategori tidak valid', 400)

  // The group comes from the session, never from the client: you can only post to your own group.
  const groupScoped = body.scope === 'group'
  if (groupScoped && auth.member.groupId === null) return jsonErr('Kamu belum tergabung di kelompok kecil', 400)
  const groupId = groupScoped ? auth.member.groupId : null

  await getDb().insert(s.prayers).values({ authorId: auth.member.id, anon: Boolean(body.anon), cat, text, groupId })

  return jsonOk(await getBootstrapPayload(auth.member), 201)
}
