import { describe, expect, it } from 'vitest'
import {
  generatePin, generateQrToken, generateResetToken, hashPassword, hashToken, signSessionToken, verifyAgainstDummy,
  verifyPassword, verifySessionToken,
} from '@/lib/server/crypto'

describe('passwords', () => {
  it('hashes with a random salt and verifies', () => {
    const a = hashPassword('remda123')
    const b = hashPassword('remda123')
    expect(a).not.toBe(b)
    expect(verifyPassword('remda123', a)).toBe(true)
    expect(verifyPassword('remda124', a)).toBe(false)
  })
  it('rejects malformed stored hashes', () => {
    expect(verifyPassword('x', 'not-a-hash')).toBe(false)
  })
  it('dummy verification always fails', () => {
    expect(verifyAgainstDummy('anything')).toBe(false)
  })
})

describe('session tokens', () => {
  const future = Date.now() + 60_000

  it('round-trips the payload including the session version', () => {
    const token = signSessionToken({ sub: 'me', exp: future, v: 3 })
    expect(verifySessionToken(token)).toEqual({ sub: 'me', exp: future, v: 3 })
  })
  it('rejects expired tokens', () => {
    expect(verifySessionToken(signSessionToken({ sub: 'me', exp: Date.now() - 1 }))).toBeNull()
  })
  it('rejects tampered payloads and signatures', () => {
    const token = signSessionToken({ sub: 'me', exp: future })
    const [body, sig] = token.split('.')
    const forgedBody = Buffer.from(JSON.stringify({ sub: 'm9', exp: future })).toString('base64url')
    expect(verifySessionToken(`${forgedBody}.${sig}`)).toBeNull()
    expect(verifySessionToken(`${body}.${sig.slice(0, -2)}xx`)).toBeNull()
    expect(verifySessionToken('garbage')).toBeNull()
  })
})

describe('random tokens', () => {
  it('reset tokens are long, url-safe and unique; only hashes are comparable', () => {
    const t1 = generateResetToken()
    const t2 = generateResetToken()
    expect(t1).toMatch(/^[\w-]{40,}$/)
    expect(t1).not.toBe(t2)
    expect(hashToken(t1)).toMatch(/^[0-9a-f]{64}$/)
    expect(hashToken(t1)).toBe(hashToken(t1))
  })
  it('QR tokens and PINs have the expected shape', () => {
    expect(generateQrToken()).toMatch(/^REMDA-[0-9A-F]{8}$/)
    expect(generatePin()).toMatch(/^\d{4}$/)
  })
})
