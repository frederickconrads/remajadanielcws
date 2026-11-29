/**
 * Validation for staff event create/update requests (pure: no DB, unit-tested in tests/unit/event-input.test.ts).
 * Times arrive as ISO strings (the form converts its WIB "datetime-local" values with wibToIso()).
 */
export type EventInput = { title: string; place: string; desc: string; startsAt: Date; endsAt: Date | null }

export const EVENT_LIMITS = { title: 120, place: 160, desc: 2000 } as const

const MIN_YEAR = 2000
const MAX_YEAR = 2100
const MAX_DURATION_MS = 31 * 24 * 60 * 60 * 1000

function parseDate(value: unknown): Date | null {
  if (typeof value !== 'string' || !value.trim()) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  const y = d.getUTCFullYear()
  return y >= MIN_YEAR && y <= MAX_YEAR ? d : null
}

export function parseEventInput(body: unknown): { ok: true; value: EventInput } | { ok: false; error: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

  const title = str(b.title)
  const place = str(b.place)
  const desc = str(b.desc)
  if (!title) return { ok: false, error: 'Nama acara wajib diisi' }
  if (title.length > EVENT_LIMITS.title) return { ok: false, error: `Nama acara maksimal ${EVENT_LIMITS.title} karakter` }
  if (!place) return { ok: false, error: 'Tempat wajib diisi' }
  if (place.length > EVENT_LIMITS.place) return { ok: false, error: `Tempat maksimal ${EVENT_LIMITS.place} karakter` }
  if (desc.length > EVENT_LIMITS.desc) return { ok: false, error: `Deskripsi maksimal ${EVENT_LIMITS.desc} karakter` }

  const startsAt = parseDate(b.startsAt)
  if (!startsAt) return { ok: false, error: 'Waktu mulai tidak valid' }

  let endsAt: Date | null = null
  if (b.endsAt !== undefined && b.endsAt !== null && b.endsAt !== '') {
    endsAt = parseDate(b.endsAt)
    if (!endsAt) return { ok: false, error: 'Waktu selesai tidak valid' }
    if (endsAt.getTime() <= startsAt.getTime()) return { ok: false, error: 'Waktu selesai harus setelah waktu mulai' }
    if (endsAt.getTime() - startsAt.getTime() > MAX_DURATION_MS) return { ok: false, error: 'Acara maksimal 31 hari' }
  }

  return { ok: true, value: { title, place, desc, startsAt, endsAt } }
}
