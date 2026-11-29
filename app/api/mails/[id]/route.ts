import { eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, parseId, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const mailId = parseId((await params).id)
  if (mailId === null) return jsonErr('ID tidak valid', 400)

  const body = (await req.json().catch(() => ({}))) as { action?: 'open' | 'thank' }
  if (body.action !== 'open' && body.action !== 'thank') return jsonErr('Aksi tidak valid', 400)

  const db = getDb()
  const [mail] = await db.select({ toId: s.mails.toId }).from(s.mails).where(eq(s.mails.id, mailId)).limit(1)
  if (!mail) return jsonErr('Pesan tidak ditemukan', 404)
  if (mail.toId !== auth.member.id) return jsonErr('Forbidden', 403)

  await db
    .update(s.mails)
    .set(body.action === 'thank' ? { opened: true, thanked: true } : { opened: true })
    .where(eq(s.mails.id, mailId))

  return jsonOk(await getBootstrapPayload(auth.member))
}
