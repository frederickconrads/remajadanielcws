import { getSessionMember } from '@/lib/server/auth'
import { jsonOk } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export const dynamic = 'force-dynamic'

export async function GET() {
  const me = await getSessionMember()
  return jsonOk(await getBootstrapPayload(me))
}
