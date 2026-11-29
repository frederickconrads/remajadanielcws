import { describe, expect, it } from 'vitest'
import { ACCOUNTS, SEED_PIN, signedIn } from './client'

describe('attendance check-in → games unlock', () => {
  it('walks a newcomer through their first check-in', async () => {
    const erick = await signedIn(ACCOUNTS.erick)

    // Games are locked for newcomers
    expect((await erick.post('/api/games/score', { game: 'trivia', delta: 10 })).status).toBe(403)

    // Wrong PIN
    const wrong = await erick.post('/api/attendance/checkin', { pin: '0000' })
    expect(wrong.status).toBe(400)

    // Correct PIN: promoted, streak continues from the seeded 3 → 4
    const ok = await erick.post('/api/attendance/checkin', { pin: SEED_PIN })
    expect(ok.status).toBe(200)
    expect(ok.json.promoted).toBe(true)
    expect(ok.json.bootstrap.me).toMatchObject({ role: 'member', checkedIn: true, streak: 4 })

    // Same session twice
    expect((await erick.post('/api/attendance/checkin', { pin: SEED_PIN })).status).toBe(409)

    // Games now unlocked and scores accumulate (upsert)
    const s1 = await erick.post('/api/games/score', { game: 'trivia', delta: 10 })
    expect(s1.status).toBe(200)
    const s2 = await erick.post('/api/games/score', { game: 'trivia', delta: 10 })
    expect(s2.json.points.trivia).toBe(20)
  })

  it('validates game score input', async () => {
    const grace = await signedIn(ACCOUNTS.grace)
    expect((await grace.post('/api/games/score', { game: 'chess', delta: 10 })).status).toBe(400)
    expect((await grace.post('/api/games/score', { game: 'trivia', delta: 51 })).status).toBe(400)
    expect((await grace.post('/api/games/score', { game: 'trivia', delta: 1.5 })).status).toBe(400)
  })

  it('rotating the session invalidates the old PIN; a second check-in the same week keeps the streak', async () => {
    const admin = await signedIn(ACCOUNTS.admin)
    const rotated = await admin.post('/api/attendance/session', {})
    expect(rotated.status).toBe(201)
    const newPin: string = rotated.json.activeSession.pin
    expect(newPin).toMatch(/^\d{4}$/)
    expect(rotated.json.adminOverview.attendedThisWeek).toBe(0)

    const erick = await signedIn(ACCOUNTS.erick)
    if (newPin !== SEED_PIN) {
      expect((await erick.post('/api/attendance/checkin', { pin: SEED_PIN })).status).toBe(400)
    }
    const again = await erick.post('/api/attendance/checkin', { pin: newPin })
    expect(again.status).toBe(200)
    expect(again.json.promoted).toBe(false)
    expect(again.json.bootstrap.me.streak).toBe(4) // same week as the first check-in → unchanged
  })
})
