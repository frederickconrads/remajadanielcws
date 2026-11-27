import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto'

const DEV_SECRET = 'remda-dev-secret-change-in-production'

/**
 * Resolved lazily (at request time, not at import) so `next build` works without the env var,
 * but a production server refuses to sign/verify sessions with the public dev secret.
 */
function getSecret(): string {
  const secret = process.env.SESSION_SECRET
  if (secret && secret.length >= 32) return secret
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET must be set (>= 32 chars) in production')
  }
  return secret || DEV_SECRET
}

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
  const sig = createHmac('sha256', getSecret()).update(body).digest('base64url')
  return `${body}.${sig}`
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [body, sig] = parts
  const expectedSig = createHmac('sha256', getSecret()).update(body).digest('base64url')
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
