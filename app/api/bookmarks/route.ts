import { and, eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { VERSES } from '@/lib/data'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, requireAuth } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { verseIdx?: number }
  const idx = body.verseIdx
  if (typeof idx !== 'number' || !Number.isInteger(idx) || idx < 0 || idx >= VERSES.length) return jsonErr('Indeks ayat tidak valid', 400)

  const db = getDb()
  const where = and(eq(s.bookmarks.memberId, auth.member.id), eq(s.bookmarks.verseIdx, idx))
  const removed = await db.delete(s.bookmarks).where(where).returning({ idx: s.bookmarks.verseIdx })
  const added = removed.length === 0
  if (added) await db.insert(s.bookmarks).values({ memberId: auth.member.id, verseIdx: idx }).onConflictDoNothing()

  return jsonOk({ added, bootstrap: await getBootstrapPayload(auth.member) })
}
