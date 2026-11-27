import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto'

const SECRET = process.env.SESSION_SECRET || 'remda-dev-secret-change-in-production'

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(':')
  if (!salt || !hashHex) return false
  const expected = Buffer.from(hashHex, 'hex')
  const actual = scryptSync(password, salt, 64)
  if (expected.length !== actual.length) return false
  return timingSafeEqual(expected, actual)
}

export type SessionPayload = { sub: string; exp: number }

export function signSessionToken(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = createHmac('sha256', SECRET).update(body).digest('base64url')
  return `${body}.${sig}`
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [body, sig] = parts
  const expectedSig = createHmac('sha256', SECRET).update(body).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expectedSig)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload
    if (!parsed?.sub || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) return null
    return parsed
  } catch {
    return null
  }
}

export function generateQrToken(): string {
  return `REMDA-${randomBytes(4).toString('hex').toUpperCase()}`
}

export function generatePin(): string {
  return String(randomInt(1000, 10000))
}
