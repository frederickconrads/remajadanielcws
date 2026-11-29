import { describe, expect, it } from 'vitest'
import {
  eventEndMs, eventStatus, formatEventDate, formatEventTime, googleCalendarUrl, isoToWibInput, nextSundayServiceMs, timeAgo, wibToIso,
} from '@/lib/format'

const HOUR = 3_600_000

describe('timeAgo', () => {
  const now = Date.parse('2026-11-28T12:00:00Z')
  it('says "just now" under a minute and for invalid input', () => {
    expect(timeAgo('2026-11-28T11:59:30Z', 'id', 'Baru saja', now)).toBe('Baru saja')
    expect(timeAgo('garbage', 'en', 'Just now', now)).toBe('Just now')
  })
  it('formats hours and days per language', () => {
    expect(timeAgo('2026-11-28T10:00:00Z', 'id', 'x', now)).toBe('2 jam yang lalu')
    expect(timeAgo('2026-11-28T10:00:00Z', 'en', 'x', now)).toBe('2 hours ago')
    expect(timeAgo('2026-11-27T12:00:00Z', 'id', 'x', now)).toBe('kemarin')
    expect(timeAgo('2026-11-27T12:00:00Z', 'en', 'x', now)).toBe('yesterday')
  })
})

describe('WIB conversions', () => {
  it('converts WIB wall-clock to UTC ISO and back', () => {
    expect(wibToIso('2026-12-19T17:00')).toBe('2026-12-19T10:00:00.000Z')
    expect(isoToWibInput('2026-12-19T10:00:00.000Z')).toBe('2026-12-19T17:00')
  })
  it('rejects invalid input', () => {
    expect(() => wibToIso('19 Des 2026')).toThrow()
  })
})

describe('nextSundayServiceMs', () => {
  it('returns the coming Sunday 09:30 WIB', () => {
    const saturday = Date.parse('2026-11-28T12:00:00+07:00')
    expect(new Date(nextSundayServiceMs(saturday)).toISOString()).toBe('2026-11-29T02:30:00.000Z')
  })
  it('skips to next week once this Sunday’s service has started', () => {
    const sundayNoon = Date.parse('2026-11-29T12:00:00+07:00')
    expect(new Date(nextSundayServiceMs(sundayNoon)).toISOString()).toBe('2026-12-06T02:30:00.000Z')
  })
})

describe('event status', () => {
  const start = '2026-12-19T10:00:00.000Z'
  const single = { startsAt: start, endsAt: null }
  const multi = { startsAt: '2027-01-02T00:00:00.000Z', endsAt: '2027-01-04T05:00:00.000Z' }

  it('assumes a 3-hour duration when there is no end', () => {
    expect(eventEndMs(single) - Date.parse(start)).toBe(3 * HOUR)
  })
  it('is upcoming, ongoing, then past', () => {
    expect(eventStatus(single, Date.parse(start) - 1)).toBe('upcoming')
    expect(eventStatus(single, Date.parse(start) + HOUR)).toBe('ongoing')
    expect(eventStatus(single, Date.parse(start) + 3 * HOUR)).toBe('past')
    expect(eventStatus(multi, Date.parse('2027-01-03T00:00:00Z'))).toBe('ongoing')
  })
})

describe('event formatting (WIB, per language)', () => {
  const natal = { startsAt: '2026-12-19T10:00:00.000Z', endsAt: null }
  const retreat = { startsAt: '2027-01-02T00:00:00.000Z', endsAt: '2027-01-04T05:00:00.000Z' }

  it('formats single-day events with weekday', () => {
    expect(formatEventDate(natal, 'id')).toBe('Sab, 19 Des 2026')
    expect(formatEventDate(natal, 'en')).toBe('Sat, Dec 19, 2026')
  })
  it('formats multi-day events as a range', () => {
    expect(formatEventDate(retreat, 'id')).toBe('2–4 Jan 2027')
    expect(formatEventDate(retreat, 'en')).toMatch(/^Jan 2\s*–\s*4, 2027$/)
  })
  it('formats times in WIB regardless of the machine timezone', () => {
    expect(formatEventTime(natal.startsAt, 'id')).toBe('17.00 WIB')
    expect(formatEventTime(natal.startsAt, 'en')).toMatch(/^05:00\sPM WIB$/)
  })
  it('builds a Google Calendar link with UTC start/end', () => {
    const url = new URL(googleCalendarUrl({ ...natal, title: 'Natal', desc: 'Drama', place: 'Aula' }))
    expect(url.searchParams.get('text')).toBe('Natal')
    expect(url.searchParams.get('dates')).toBe('20261219T100000Z/20261219T130000Z')
  })
})
