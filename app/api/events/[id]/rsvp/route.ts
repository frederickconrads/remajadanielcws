import { and, eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { eventStatus } from '@/lib/format'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, parseId, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const eventId = parseId((await params).id)
  if (eventId === null) return jsonErr('ID tidak valid', 400)

  const db = getDb()
  const [event] = await db.select({ startsAt: s.events.startsAt, endsAt: s.events.endsAt }).from(s.events).where(eq(s.events.id, eventId)).limit(1)
  if (!event) return jsonErr('Acara tidak ditemukan', 404)

  const removed = await db
    .delete(s.eventRsvps)
    .where(and(eq(s.eventRsvps.eventId, eventId), eq(s.eventRsvps.memberId, auth.member.id)))
    .returning({ id: s.eventRsvps.eventId })
  if (removed.length === 0) {
    // Same rule as the UI: RSVP allowed until the event has ended (ongoing events still accept RSVPs).
    const status = eventStatus({ startsAt: event.startsAt.toISOString(), endsAt: event.endsAt?.toISOString() ?? null })
    if (status === 'past') return jsonErr('Acara ini sudah lewat', 400)
    await db.insert(s.eventRsvps).values({ eventId, memberId: auth.member.id }).onConflictDoNothing()
  }

  return jsonOk(await getBootstrapPayload(auth.member))
}
