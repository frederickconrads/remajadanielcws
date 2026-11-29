import { sql } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

const GAMES = ['trivia', 'scramble', 'guess'] as const
type Game = (typeof GAMES)[number]

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  if (auth.member.role === 'newcomer' || auth.member.role === 'guest') {
    return jsonErr('Lakukan absensi terlebih dahulu untuk membuka Game', 403)
  }

  const body = (await req.json().catch(() => ({}))) as { game?: Game; delta?: number }
  const game = body.game
  const delta = body.delta
  if (!game || !GAMES.includes(game)) return jsonErr('Game tidak valid', 400)
  if (typeof delta !== 'number' || !Number.isInteger(delta) || delta <= 0 || delta > 50) {
    return jsonErr('Skor tidak valid', 400)
  }

  // Upsert: create the score row if missing, otherwise add delta to the chosen game column.
  const col = s.gameScores[game]
  await getDb()
    .insert(s.gameScores)
    .values({ memberId: auth.member.id, [game]: delta })
    .onConflictDoUpdate({ target: s.gameScores.memberId, set: { [game]: sql`${col} + ${delta}` } })

  return jsonOk(await getBootstrapPayload(auth.member))
}
