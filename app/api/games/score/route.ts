import { NextRequest } from 'next/server'
import { getDb } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  if (auth.member.role === 'newcomer' || auth.member.role === 'guest') {
    return jsonErr('Lakukan absensi terlebih dahulu untuk membuka Game', 403)
  }

  const body = (await req.json().catch(() => ({}))) as { game?: 'trivia' | 'scramble' | 'guess'; delta?: number }
  const game = body.game
  const delta = body.delta
  if (game !== 'trivia' && game !== 'scramble' && game !== 'guess') return jsonErr('Game tidak valid', 400)
  if (typeof delta !== 'number' || !Number.isInteger(delta) || delta <= 0 || delta > 50) {
    return jsonErr('Skor tidak valid', 400)
  }

  const db = getDb()
  db.prepare('INSERT OR IGNORE INTO game_scores (member_id, trivia, scramble, guess) VALUES (?, 0, 0, 0)').run(auth.member.id)
  if (game === 'trivia') db.prepare('UPDATE game_scores SET trivia = trivia + ? WHERE member_id = ?').run(delta, auth.member.id)
  if (game === 'scramble') db.prepare('UPDATE game_scores SET scramble = scramble + ? WHERE member_id = ?').run(delta, auth.member.id)
  if (game === 'guess') db.prepare('UPDATE game_scores SET guess = guess + ? WHERE member_id = ?').run(delta, auth.member.id)

  return jsonOk(getBootstrapPayload(auth.member))
}
