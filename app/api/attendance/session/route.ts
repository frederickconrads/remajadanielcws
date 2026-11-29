import { eq } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { generatePin, generateQrToken } from '@/lib/server/crypto'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonOk, requireStaff } from '@/lib/server/http'
import { getBootstrapPayload } from '@/lib/server/queries'

export async function POST(req: NextRequest) {
  const auth = await requireStaff()
  if ('response' in auth) return auth.response

  const body = (await req.json().catch(() => ({}))) as { title?: string; hoursValid?: number }
  const title = body.title?.trim().slice(0, 120) || 'Ibadah Remda Minggu'
  const hours = typeof body.hoursValid === 'number' && body.hoursValid > 0 && body.hoursValid <= 24 ? body.hoursValid : 3

  await getDb().transaction(async (tx) => {
    await tx.update(s.attendanceSessions).set({ active: false }).where(eq(s.attendanceSessions.active, true))
    await tx.insert(s.attendanceSessions).values({
      title,
      qrToken: generateQrToken(),
      pin: generatePin(),
      expiresAt: new Date(Date.now() + hours * 3_600_000),
      createdBy: auth.member.id,
      active: true,
    })
  })

  return jsonOk(await getBootstrapPayload(auth.member), 201)
}
