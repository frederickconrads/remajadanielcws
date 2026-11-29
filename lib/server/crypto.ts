import { createHash, createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto'

/** Name of the HMAC-signed session cookie (shared by auth.ts and proxy.ts). */
export const SESSION_COOKIE = 'remda_session'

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

/**
 * A valid hash of a random throwaway password. Login verifies against it when the email is unknown, so
 * "no such account" and "wrong password" take the same time (no account enumeration via timing).
 */
let dummyHash: string | null = null
export function verifyAgainstDummy(password: string): false {
  dummyHash ??= hashPassword(randomBytes(16).toString('hex'))
  verifyPassword(password, dummyHash)
  return false
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(':')
  if (!salt || !hashHex) return false
  const expected = Buffer.from(hashHex, 'hex')
  const actual = scryptSync(password, salt, 64)
  if (expected.length !== actual.length) return false
  return timingSafeEqual(expected, actual)
}

/** `v` = members.session_version at sign-in; bumping the column revokes every older token. */
export type SessionPayload = { sub: string; exp: number; v?: number }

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

/** Opaque one-time token for password reset links (only its hash is stored). */
export function generateResetToken(): string {
  return randomBytes(32).toString('base64url')
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function generateQrToken(): string {
  return `REMDA-${randomBytes(4).toString('hex').toUpperCase()}`
}

export function generatePin(): string {
  return String(randomInt(1000, 10000))
}
