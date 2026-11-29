import { describe, expect, it } from 'vitest'
import { GROUP_LIMITS, parseAnnouncement, parseGroupInput, parseMeetingInput, todayWIB } from '@/lib/server/group-input'

describe('parseGroupInput', () => {
  it('requires a name for staff and normalises the meeting time', () => {
    const res = parseGroupInput({ name: ' KK Daniel ', meetingDay: 3, meetingTime: '18.30', meetingPlace: ' Rumah Debora ' }, true)
    expect(res).toEqual({
      ok: true,
      value: { name: 'KK Daniel', description: '', meetingDay: 3, meetingTime: '18:30', meetingPlace: 'Rumah Debora' },
    })
    expect(parseGroupInput({ name: '' }, true).ok).toBe(false)
  })

  it('ignores the name for leaders (details only)', () => {
    const res = parseGroupInput({ name: 'Hacked', description: 'Baru', meetingTime: '7:05' }, false)
    expect(res.ok && res.value).toEqual({ description: 'Baru', meetingDay: null, meetingTime: '07:05', meetingPlace: '' })
  })

  it('treats empty schedule fields as "not set"', () => {
    const res = parseGroupInput({ name: 'X', meetingDay: '', meetingTime: '' }, true)
    expect(res.ok && [res.value.meetingDay, res.value.meetingTime]).toEqual([null, null])
  })

  it.each([
    [{ name: 'x'.repeat(GROUP_LIMITS.name + 1) }, /Nama/],
    [{ name: 'X', meetingDay: 7 }, /Hari/],
    [{ name: 'X', meetingDay: 1.5 }, /Hari/],
    [{ name: 'X', meetingTime: '25:00' }, /Jam/],
    [{ name: 'X', meetingTime: 'sore' }, /Jam/],
    [{ name: 'X', description: 'x'.repeat(GROUP_LIMITS.description + 1) }, /Deskripsi/],
  ])('rejects invalid input %#', (body, message) => {
    const res = parseGroupInput(body, true)
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(message)
  })
})

describe('parseAnnouncement', () => {
  it('trims and bounds the text', () => {
    expect(parseAnnouncement({ text: '  Halo  ' })).toEqual({ ok: true, value: 'Halo' })
    expect(parseAnnouncement({ text: ' ' }).ok).toBe(false)
    expect(parseAnnouncement({ text: 'x'.repeat(GROUP_LIMITS.announcement + 1) }).ok).toBe(false)
    expect(parseAnnouncement(null).ok).toBe(false)
  })
})

describe('parseMeetingInput', () => {
  const now = Date.parse('2026-11-28T20:00:00+07:00') // Saturday evening WIB

  it('uses the WIB calendar day for "today"', () => {
    expect(todayWIB(Date.parse('2026-11-28T18:30:00Z'))).toBe('2026-11-29') // already Sunday 01:30 WIB
    expect(todayWIB(now)).toBe('2026-11-28')
  })

  it('accepts a past or same-day meeting and de-duplicates attendees', () => {
    const res = parseMeetingInput({ heldOn: '2026-11-28', note: ' Yosua 1 ', attendeeIds: ['m5', 'm7', 'm5'] }, now)
    expect(res).toEqual({ ok: true, value: { heldOn: '2026-11-28', note: 'Yosua 1', attendeeIds: ['m5', 'm7'] } })
  })

  it.each([
    [{ heldOn: '2026-02-30' }, /Tanggal/],
    [{ heldOn: '28-11-2026' }, /Tanggal/],
    [{ heldOn: '2026-11-29' }, /masa depan/],
    [{ heldOn: '2026-11-20', attendeeIds: 'm5' }, /hadir/],
    [{ heldOn: '2026-11-20', attendeeIds: [1, 2] }, /hadir/],
    [{ heldOn: '2026-11-20', note: 'x'.repeat(GROUP_LIMITS.note + 1) }, /Catatan/],
  ])('rejects invalid input %#', (body, message) => {
    const res = parseMeetingInput(body, now)
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(message)
  })
})
