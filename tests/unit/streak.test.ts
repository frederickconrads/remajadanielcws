import { describe, expect, it } from 'vitest'
import { nextStreak, weekIndexWIB } from '@/lib/server/streak'

const at = (iso: string) => Date.parse(iso)

describe('weekIndexWIB', () => {
  it('treats Monday 00:00 – Sunday 23:59 WIB as one week', () => {
    expect(weekIndexWIB(at('2026-11-23T00:00:00+07:00'))).toBe(weekIndexWIB(at('2026-11-29T23:59:00+07:00')))
  })

  it('starts a new week at Monday 00:00 WIB (not UTC)', () => {
    const sundayNight = at('2026-11-29T23:30:00+07:00')
    const mondayEarly = at('2026-11-30T00:30:00+07:00') // still Sunday in UTC
    expect(weekIndexWIB(mondayEarly) - weekIndexWIB(sundayNight)).toBe(1)
  })
})

describe('nextStreak', () => {
  const now = at('2026-11-29T09:30:00+07:00')

  it('starts at 1 for a brand-new member', () => {
    expect(nextStreak(0, null, now)).toBe(1)
  })

  it('continues a stored streak when there is no check-in history yet', () => {
    expect(nextStreak(3, null, now)).toBe(4)
  })

  it('does not grow twice in the same week', () => {
    expect(nextStreak(3, '2026-11-25T18:30:00+07:00', now)).toBe(3)
    expect(nextStreak(0, '2026-11-25T18:30:00+07:00', now)).toBe(1)
  })

  it('grows by one when the previous check-in was last week', () => {
    expect(nextStreak(3, '2026-11-22T09:30:00+07:00', now)).toBe(4)
  })

  it('resets to 1 after a missed week', () => {
    expect(nextStreak(7, '2026-11-08T09:30:00+07:00', now)).toBe(1)
  })

  it('treats an unparsable timestamp as no history', () => {
    expect(nextStreak(5, 'not-a-date', now)).toBe(1)
  })
})
