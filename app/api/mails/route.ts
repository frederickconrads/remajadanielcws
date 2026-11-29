import { eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { toId?: string; text?: string }
  const toId = body.toId?.trim() ?? ''
  const text = body.text?.trim() ?? ''
  if (!toId || !text || text.length > 500) return jsonErr('Data pesan tidak valid', 400)
  if (toId === auth.member.id) return jsonErr('Tidak bisa mengirim ke diri sendiri', 400)

  const db = getDb()
  const [target] = await db.select({ id: s.members.id }).from(s.members).where(eq(s.members.id, toId)).limit(1)
  if (!target) return jsonErr('Penerima tidak ditemukan', 404)

  await db.insert(s.mails).values({ fromId: auth.member.id, fromName: auth.member.name, toId, text })

  return jsonOk(await getBootstrapPayload(auth.member), 201)
}
