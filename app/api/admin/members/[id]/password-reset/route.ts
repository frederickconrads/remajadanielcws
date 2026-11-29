import { and, eq, isNull } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { generateResetToken, hashToken } from '@/lib/server/crypto'
import { getDb, schema as s } from '@/lib/server/db'
import { jsonErr, jsonOk, requireStaff } from '@/lib/server/http'

const RESET_TTL_MS = 24 * 60 * 60 * 1000

/**
 * Staff creates a one-time password reset link for a member (no email service yet: staff sends it privately,
 * e.g. via WhatsApp). Creating a new link invalidates the member's previous unused links.
 * Response: { url, expiresAt, name } — the raw token exists only in this response.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff()
  if ('response' in auth) return auth.response

  const { id } = await params
  if (id === auth.member.id) return jsonErr('Ganti password-mu sendiri lewat halaman Profil', 400)

  const db = getDb()
  const [member] = await db.select({ id: s.members.id, name: s.members.name }).from(s.members).where(eq(s.members.id, id)).limit(1)
  if (!member) return jsonErr('Anggota tidak ditemukan', 404)

  const token = generateResetToken()
  const expiresAt = new Date(Date.now() + RESET_TTL_MS)
  await db.transaction(async (tx) => {
    await tx.delete(s.passwordResetTokens).where(and(eq(s.passwordResetTokens.memberId, id), isNull(s.passwordResetTokens.usedAt)))
    await tx.insert(s.passwordResetTokens).values({ memberId: id, tokenHash: hashToken(token), createdBy: auth.member.id, expiresAt })
  })

  const url = new URL(`/reset-password?token=${token}`, req.nextUrl.origin).toString()
  return jsonOk({ url, expiresAt: expiresAt.toISOString(), name: member.name }, 201)
}
