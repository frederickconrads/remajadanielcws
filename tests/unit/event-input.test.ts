import { describe, expect, it } from 'vitest'
import { EVENT_LIMITS, parseEventInput } from '@/lib/server/event-input'

const valid = {
  title: '  Natal Remda  ',
  place: 'Aula Utama',
  desc: 'Drama dan makan malam',
  startsAt: '2026-12-19T10:00:00.000Z',
}

describe('parseEventInput', () => {
  it('trims text and parses dates', () => {
    const res = parseEventInput(valid)
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.value.title).toBe('Natal Remda')
    expect(res.value.startsAt.toISOString()).toBe('2026-12-19T10:00:00.000Z')
    expect(res.value.endsAt).toBeNull()
  })

  it('accepts an optional end after the start, treating "" and null as no end', () => {
    const multi = parseEventInput({ ...valid, endsAt: '2026-12-21T05:00:00.000Z' })
    expect(multi.ok && multi.value.endsAt?.toISOString()).toBe('2026-12-21T05:00:00.000Z')
    expect(parseEventInput({ ...valid, endsAt: '' }).ok).toBe(true)
    expect(parseEventInput({ ...valid, endsAt: null }).ok).toBe(true)
  })

  it.each([
    [{ ...valid, title: '   ' }, /Nama acara/],
    [{ ...valid, title: 'x'.repeat(EVENT_LIMITS.title + 1) }, /maksimal/],
    [{ ...valid, place: '' }, /Tempat/],
    [{ ...valid, desc: 'x'.repeat(EVENT_LIMITS.desc + 1) }, /Deskripsi/],
    [{ ...valid, startsAt: 'besok' }, /mulai/],
    [{ ...valid, startsAt: '1899-01-01T00:00:00Z' }, /mulai/],
    [{ ...valid, endsAt: 'kapan-kapan' }, /selesai/],
    [{ ...valid, endsAt: valid.startsAt }, /setelah/],
    [{ ...valid, endsAt: '2026-12-18T10:00:00.000Z' }, /setelah/],
    [{ ...valid, endsAt: '2027-03-01T10:00:00.000Z' }, /31 hari/],
  ])('rejects invalid input %#', (body, message) => {
    const res = parseEventInput(body)
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(message)
  })

  it('rejects non-object bodies', () => {
    expect(parseEventInput(null).ok).toBe(false)
    expect(parseEventInput('x').ok).toBe(false)
  })
})
