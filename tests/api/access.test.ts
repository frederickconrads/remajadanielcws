import { describe, expect, it } from 'vitest'
import { ACCOUNTS, Session, signedIn } from './client'

describe('route protection (proxy.ts)', () => {
  it('sends guests to /welcome or to /login with a return path', async () => {
    const s = new Session()
    const home = await s.get('/')
    expect(home.status).toBe(307)
    expect(s.redirectPath(home)).toBe('/welcome')

    const prayer = await s.get('/prayer?x=1')
    expect(prayer.status).toBe(307)
    expect(s.redirectPath(prayer)).toBe('/login?next=%2Fprayer%3Fx%3D1')
  })

  it('serves public pages and static files to guests', async () => {
    const s = new Session()
    for (const path of ['/welcome', '/login', '/register', '/reset-password', '/icon.svg']) {
      expect((await s.get(path)).status, path).toBe(200)
    }
  })

  it('drops a forged session cookie', async () => {
    const s = new Session()
    s.cookies.set('remda_session', 'eyJzdWIiOiJtOSIsImV4cCI6OTk5OTk5OTk5OTk5OX0.forged')
    const res = await s.get('/admin')
    expect(s.redirectPath(res)).toBe('/login?next=%2Fadmin')
    expect(s.cookies.has('remda_session')).toBe(false)
  })

  it('keeps signed-in users out of guest pages and honours only safe ?next= targets', async () => {
    const s = await signedIn(ACCOUNTS.erick)
    expect((await s.get('/prayer')).status).toBe(200)
    expect(s.redirectPath(await s.get('/welcome'))).toBe('/')
    expect(s.redirectPath(await s.get('/login?next=%2Fevents'))).toBe('/events')
    for (const evil of ['%2F%2Fevil.com', 'https%3A%2F%2Fevil.com', '%2F%5Cevil.com']) {
      expect(s.redirectPath(await s.get(`/login?next=${evil}`)), evil).toBe('/')
    }
    // The reset page stays reachable while signed in (a link may be opened on a shared device)
    expect((await s.get('/reset-password?token=x')).status).toBe(200)
  })
})

describe('API authorization', () => {
  it('rejects anonymous writes with 401', async () => {
    const s = new Session()
    expect((await s.post('/api/prayers', { text: 'x', cat: 'school' })).status).toBe(401)
    expect((await s.post('/api/attendance/checkin', { pin: '2026' })).status).toBe(401)
  })

  it('enforces role-specific endpoints', async () => {
    const member = await signedIn(ACCOUNTS.grace)
    expect((await member.post('/api/songs', { title: 'X', lyrics: '[C]x' })).status).toBe(403)
    expect((await member.post('/api/attendance/session')).status).toBe(403)
    expect((await member.patch('/api/admin/members/m2/role', { role: 'admin' })).status).toBe(403)

    const team = await signedIn(ACCOUNTS.kevin)
    expect((await team.post('/api/songs', { title: 'Lagu Baru', lyrics: '[C]Haleluya' })).status).toBe(200)
    expect((await team.patch('/api/admin/members/m2/role', { role: 'admin' })).status).toBe(403)
  })

  it('lets staff manage roles but not their own', async () => {
    const admin = await signedIn(ACCOUNTS.admin)
    const promoted = await admin.patch('/api/admin/members/m2/role', { role: 'team' })
    expect(promoted.status).toBe(200)
    expect(promoted.json.members.find((m: { id: string }) => m.id === 'm2').role).toBe('team')
    expect((await admin.patch('/api/admin/members/m9/role', { role: 'member' })).status).toBe(400)
    expect((await admin.patch('/api/admin/members/m2/role', { role: 'guest' })).status).toBe(400)
  })

  it('hides staff-only data from members', async () => {
    const member = (await signedIn(ACCOUNTS.grace)).bootstrap()
    const staff = (await signedIn(ACCOUNTS.mentor)).bootstrap()
    const [m, st] = await Promise.all([member, staff])
    expect(m.activeSession).toBeNull()
    expect(m.adminOverview).toBeNull()
    expect(m.members.every((x: { bday: string }) => x.bday === '')).toBe(true)
    expect(st.activeSession.pin).toMatch(/^\d{4}$/)
    expect(st.members.some((x: { bday: string }) => x.bday !== '')).toBe(true)
  })
})
