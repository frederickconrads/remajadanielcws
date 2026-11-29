import { describe, expect, it } from 'vitest'
import { ACCOUNTS, PASSWORD, Session } from './client'

describe('login', () => {
  it('requires an email (display names are not unique)', async () => {
    const res = await new Session().post('/api/auth/login', { identifier: 'Erick', password: PASSWORD })
    expect(res.status).toBe(400)
    expect(res.json.error).toMatch(/email/i)
  })

  it('gives the same answer for an unknown email and a wrong password', async () => {
    const s = new Session()
    const unknown = await s.post('/api/auth/login', { email: 'tidak.ada@remda.local', password: 'salah' })
    const wrong = await s.post('/api/auth/login', { email: ACCOUNTS.grace, password: 'salah' })
    expect(unknown.status).toBe(401)
    expect(wrong.status).toBe(401)
    expect(unknown.json).toEqual(wrong.json)
  })

  it('signs in case-insensitively and returns the member snapshot', async () => {
    const s = new Session()
    const res = await s.post('/api/auth/login', { email: 'ERICK@Remda.Local', password: PASSWORD })
    expect(res.status).toBe(200)
    expect(res.json.me).toMatchObject({ id: 'me', name: 'Erick', role: 'newcomer' })
    expect(s.cookies.has('remda_session')).toBe(true)
    expect((await s.bootstrap()).me.id).toBe('me')
  })

  it('locks an account for a while after 5 failed attempts, even for the right password', async () => {
    const s = new Session()
    for (let i = 0; i < 5; i++) {
      expect((await s.post('/api/auth/login', { email: ACCOUNTS.dave, password: 'salah' })).status).toBe(401)
    }
    const locked = await new Session().post('/api/auth/login', { email: ACCOUNTS.dave, password: PASSWORD })
    expect(locked.status).toBe(429)
    expect(Number(locked.headers.get('retry-after'))).toBeGreaterThan(0)
    expect(locked.json.error).toMatch(/Coba lagi/)
  })
})

describe('register', () => {
  it('creates a newcomer and signs them in', async () => {
    const s = new Session()
    const res = await s.post('/api/auth/register', { name: 'Budi', email: 'budi@test.id', password: 'rahasia1', bday: '07-17' })
    expect(res.status).toBe(201)
    expect(res.json.me).toMatchObject({ name: 'Budi', role: 'newcomer', bday: '07-17' })
    expect(res.json.me.id).toMatch(/^u_/)
    expect((await s.bootstrap()).me.name).toBe('Budi')
  })

  it('rejects a duplicate email regardless of case', async () => {
    const res = await new Session().post('/api/auth/register', { name: 'Erick 2', email: 'Erick@REMDA.local', password: 'rahasia1' })
    expect(res.status).toBe(409)
  })

  it.each([
    [{ name: 'A', email: 'a@b.id', password: 'rahasia1' }, /Nama/],
    [{ name: 'Andi', email: 'bukan-email', password: 'rahasia1' }, /Email/],
    [{ name: 'Andi', email: 'andi@test.id', password: '123' }, /Password/],
  ])('validates input %#', async (body, message) => {
    const res = await new Session().post('/api/auth/register', body)
    expect(res.status).toBe(400)
    expect(res.json.error).toMatch(message)
  })

  it('limits sign-ups per network', async () => {
    const s = new Session()
    for (let i = 0; i < 5; i++) {
      expect((await s.post('/api/auth/register', { name: `Tes ${i}`, email: `tes${i}@x.id`, password: 'rahasia1' })).status).toBe(201)
    }
    expect((await s.post('/api/auth/register', { name: 'Tes 6', email: 'tes6@x.id', password: 'rahasia1' })).status).toBe(429)
  })
})

describe('logout', () => {
  it('clears the session; guests get no community data', async () => {
    const s = new Session()
    await s.login(ACCOUNTS.erick)
    expect((await s.post('/api/auth/logout')).status).toBe(200)
    const boot = await s.bootstrap()
    expect(boot.me).toBeNull()
    expect(boot.prayers).toEqual([])
    expect(boot.members).toEqual([])
  })
})
