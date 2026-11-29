import { clearSessionCookie } from '@/lib/server/auth'
import { jsonOk } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST() {
  await clearSessionCookie()
  return jsonOk(await getBootstrapPayload(null))
}
