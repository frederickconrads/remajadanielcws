import { NextRequest } from 'next/server'
import { getDb, schema as s } from '@/lib/server/db'
import { parseEventInput } from '@/lib/server/event-input'
import { jsonErr, jsonOk, requireStaff } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

/** Staff: create an event. Body: { title, place, desc?, startsAt (ISO), endsAt? (ISO) }. */
export async function POST(req: NextRequest) {
  const auth = await requireStaff()
  if ('response' in auth) return auth.response

  const parsed = parseEventInput(await req.json().catch(() => ({})))
  if (!parsed.ok) return jsonErr(parsed.error, 400)

  await getDb().insert(s.events).values({ ...parsed.value, baseGoing: 0 })
  return jsonOk(await getBootstrapPayload(auth.member), 201)
}
