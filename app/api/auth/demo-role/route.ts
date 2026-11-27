import { NextRequest } from 'next/server'
import type { Role } from '@/lib/data'
import { clearSessionCookie, isDemoModeEnabled, setSessionCookie, type MemberRow } from '@/lib/server/auth'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

const VALID_ROLES: Role[] = ['guest', 'newcomer', 'member', 'team', 'admin', 'mentor']

export async function POST(req: NextRequest) {
  if (!isDemoModeEnabled()) {
    return jsonErr('Demo mode is disabled in production', 403)
  }
  const body = (await req.json().catch(() => ({}))) as { role?: Role }
  const role = body.role
  if (!role || !VALID_ROLES.includes(role)) return jsonErr('Invalid role', 400)

  if (role === 'guest') {
    await clearSessionCookie()
    return jsonOk(getBootstrapPayload(null))
  }

  const db = getDb()
  // Switch demo account 'me' to the selected role so user keeps their demo profile context
  db.prepare('UPDATE members SET role = ? WHERE id = ?').run(role, 'me')
  if (role === 'newcomer') {
    const activeSess = db.prepare('SELECT id FROM attendance_sessions WHERE active = 1 ORDER BY id DESC LIMIT 1').get() as
      | { id: number }
      | undefined
    if (activeSess) {
      const res = db.prepare('DELETE FROM attendance_logs WHERE session_id = ? AND member_id = ?').run(activeSess.id, 'me')
      // Undo the streak bump from that check-in so repeated demo resets don't inflate it.
      if (Number(res.changes) > 0) db.prepare('UPDATE members SET streak = MAX(streak - 1, 0) WHERE id = ?').run('me')
    }
  }
  await setSessionCookie('me')
  const me = db
    .prepare('SELECT id, name, email, role, avatar, bday, bio, streak FROM members WHERE id = ?')
    .get('me') as MemberRow
  return jsonOk(getBootstrapPayload(me))
}
