import { describe, expect, it } from 'vitest'
import { ACCOUNTS, PASSWORD, Session, signedIn } from './client'

function tokenFrom(url: string) {
  return new URL(url).searchParams.get('token') ?? ''
}

describe('staff-issued password reset', () => {
  it('only staff can create links, and not for themselves', async () => {
    const member = await signedIn(ACCOUNTS.grace)
    expect((await member.post('/api/admin/members/me/password-reset')).status).toBe(403)

    const admin = await signedIn(ACCOUNTS.admin)
    expect((await admin.post('/api/admin/members/m9/password-reset')).status).toBe(400)
    expect((await admin.post('/api/admin/members/nobody/password-reset')).status).toBe(404)
  })

  it('resets the password, signs out every device and is single-use', async () => {
    const device1 = await signedIn(ACCOUNTS.erick)
    const device2 = await signedIn(ACCOUNTS.erick)

    const admin = await signedIn(ACCOUNTS.admin)
    const link = await admin.post('/api/admin/members/me/password-reset')
    expect(link.status).toBe(201)
    expect(link.json.name).toBe('Erick')
    const token = tokenFrom(link.json.url)

    const anon = new Session()
    expect((await anon.get(`/api/auth/reset-password?token=${token}`)).json).toEqual({ valid: true, name: 'Erick' })
    expect((await anon.get('/api/auth/reset-password?token=bogus-token-bogus-token')).json).toEqual({ valid: false })

    expect((await anon.post('/api/auth/reset-password', { token, password: '123' })).status).toBe(400)
    expect((await anon.post('/api/auth/reset-password', { token, password: 'barubaru1' })).status).toBe(200)
    expect((await anon.post('/api/auth/reset-password', { token, password: 'lagi-lagi1' })).status).toBe(400)

    // Both existing sessions are revoked (server-side check of session_version)
    expect((await device1.bootstrap()).me).toBeNull()
    expect((await device2.post('/api/prayers/1/pray')).status).toBe(401)

    // Old password no longer works, the new one does
    expect((await new Session().post('/api/auth/login', { email: ACCOUNTS.erick, password: PASSWORD })).status).toBe(401)
    expect((await new Session().post('/api/auth/login', { email: ACCOUNTS.erick, password: 'barubaru1' })).status).toBe(200)
  })

  it('a newer link invalidates the previous unused one', async () => {
    const admin = await signedIn(ACCOUNTS.admin)
    const first = tokenFrom((await admin.post('/api/admin/members/m3/password-reset')).json.url)
    const second = tokenFrom((await admin.post('/api/admin/members/m3/password-reset')).json.url)
    const anon = new Session()
    expect((await anon.get(`/api/auth/reset-password?token=${first}`)).json.valid).toBe(false)
    expect((await anon.get(`/api/auth/reset-password?token=${second}`)).json.valid).toBe(true)
  })
})

describe('change own password', () => {
  it('requires the current password, keeps this device and signs out the others', async () => {
    const here = await signedIn(ACCOUNTS.mentor)
    const elsewhere = await signedIn(ACCOUNTS.mentor)

    expect((await here.post('/api/profile/password', { current: 'salah', next: 'ganti1234' })).status).toBe(400)
    expect((await here.post('/api/profile/password', { current: PASSWORD, next: PASSWORD })).status).toBe(400)
    expect((await here.post('/api/profile/password', { current: PASSWORD, next: '123' })).status).toBe(400)

    const ok = await here.post('/api/profile/password', { current: PASSWORD, next: 'ganti1234' })
    expect(ok.status).toBe(200)
    expect((await here.bootstrap()).me?.id).toBe('m6')
    expect((await elsewhere.bootstrap()).me).toBeNull()
    expect((await new Session().post('/api/auth/login', { email: ACCOUNTS.mentor, password: 'ganti1234' })).status).toBe(200)
  })
})
