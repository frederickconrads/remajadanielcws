import { eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { getDb, schema as s } from '@/lib/server/db'
import { parseEventInput } from '@/lib/server/event-input'
import { jsonErr, jsonOk, parseId, requireStaff } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

type Ctx = { params: Promise<{ id: string }> }

/** Staff: replace an event's details (same body as POST /api/events). RSVPs are kept. */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const auth = await requireStaff()
  if ('response' in auth) return auth.response

  const eventId = parseId((await params).id)
  if (eventId === null) return jsonErr('ID tidak valid', 400)

  const parsed = parseEventInput(await req.json().catch(() => ({})))
  if (!parsed.ok) return jsonErr(parsed.error, 400)

  const updated = await getDb().update(s.events).set(parsed.value).where(eq(s.events.id, eventId)).returning({ id: s.events.id })
  if (updated.length === 0) return jsonErr('Acara tidak ditemukan', 404)
  return jsonOk(await getBootstrapPayload(auth.member))
}

/** Staff: delete an event and (via ON DELETE CASCADE) its RSVPs. */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const auth = await requireStaff()
  if ('response' in auth) return auth.response

  const eventId = parseId((await params).id)
  if (eventId === null) return jsonErr('ID tidak valid', 400)

  const deleted = await getDb().delete(s.events).where(eq(s.events.id, eventId)).returning({ id: s.events.id })
  if (deleted.length === 0) return jsonErr('Acara tidak ditemukan', 404)
  return jsonOk(await getBootstrapPayload(auth.member))
}
