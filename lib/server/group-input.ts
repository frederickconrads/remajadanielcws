import { todayWIB } from '../format'

export { todayWIB }

/**
 * Validation for small-group requests (pure: no DB; unit-tested in tests/unit/group-input.test.ts).
 */

export const GROUP_LIMITS = { name: 60, description: 500, place: 160, announcement: 1000, note: 500, attendees: 200 } as const

type Result<T> = { ok: true; value: T } | { ok: false; error: string }
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

export type GroupDetails = {
  description: string
  meetingDay: number | null
  meetingTime: string | null
  meetingPlace: string
}

/**
 * Group info. `name` is required when `withName` (staff create/update); leaders may only edit the details.
 * meetingTime accepts "HH:mm" or "HH.mm" (Indonesian style) and is normalised to "HH:mm".
 */
export function parseGroupInput(body: unknown, withName: true): Result<GroupDetails & { name: string }>
export function parseGroupInput(body: unknown, withName: false): Result<GroupDetails>
export function parseGroupInput(body: unknown, withName: boolean): Result<GroupDetails & { name?: string }> {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>

  let name: string | undefined
  if (withName) {
    name = str(b.name)
    if (!name) return { ok: false, error: 'Nama kelompok wajib diisi' }
    if (name.length > GROUP_LIMITS.name) return { ok: false, error: `Nama kelompok maksimal ${GROUP_LIMITS.name} karakter` }
  }

  const description = str(b.description)
  if (description.length > GROUP_LIMITS.description) return { ok: false, error: `Deskripsi maksimal ${GROUP_LIMITS.description} karakter` }

  const meetingPlace = str(b.meetingPlace)
  if (meetingPlace.length > GROUP_LIMITS.place) return { ok: false, error: `Tempat maksimal ${GROUP_LIMITS.place} karakter` }

  let meetingDay: number | null = null
  if (b.meetingDay !== undefined && b.meetingDay !== null && b.meetingDay !== '') {
    const d = Number(b.meetingDay)
    if (!Number.isInteger(d) || d < 0 || d > 6) return { ok: false, error: 'Hari pertemuan tidak valid' }
    meetingDay = d
  }

  let meetingTime: string | null = null
  const rawTime = str(b.meetingTime)
  if (rawTime) {
    const m = rawTime.match(/^(\d{1,2})[:.](\d{2})$/)
    if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return { ok: false, error: 'Jam pertemuan tidak valid (contoh 18:30)' }
    meetingTime = `${m[1].padStart(2, '0')}:${m[2]}`
  }

  return { ok: true, value: { ...(withName ? { name } : {}), description, meetingDay, meetingTime, meetingPlace } }
}

export function parseAnnouncement(body: unknown): Result<string> {
  const text = str((body as Record<string, unknown> | null)?.text)
  if (!text) return { ok: false, error: 'Pengumuman tidak boleh kosong' }
  if (text.length > GROUP_LIMITS.announcement) return { ok: false, error: `Pengumuman maksimal ${GROUP_LIMITS.announcement} karakter` }
  return { ok: true, value: text }
}


export type MeetingInput = { heldOn: string; note: string; attendeeIds: string[] }

/** A group meeting record. The date must be a real day, not after today (WIB). */
export function parseMeetingInput(body: unknown, now = Date.now()): Result<MeetingInput> {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const heldOn = str(b.heldOn)
  const m = heldOn.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  const d = m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : null
  if (!m || !d || d.toISOString().slice(0, 10) !== heldOn || Number(m[1]) < 2000) {
    return { ok: false, error: 'Tanggal pertemuan tidak valid' }
  }
  if (heldOn > todayWIB(now)) return { ok: false, error: 'Tanggal pertemuan tidak boleh di masa depan' }

  const note = str(b.note)
  if (note.length > GROUP_LIMITS.note) return { ok: false, error: `Catatan maksimal ${GROUP_LIMITS.note} karakter` }

  const raw = b.attendeeIds ?? []
  if (!Array.isArray(raw) || raw.length > GROUP_LIMITS.attendees || !raw.every((x) => typeof x === 'string' && x.length <= 64)) {
    return { ok: false, error: 'Daftar hadir tidak valid' }
  }
  return { ok: true, value: { heldOn, note, attendeeIds: [...new Set(raw as string[])] } }
}
