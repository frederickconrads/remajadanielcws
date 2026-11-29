/** Shared, client-safe formatting helpers. */

export const APP_TIME_ZONE = 'Asia/Jakarta'

/**
 * Relative time like "2 jam yang lalu" / "2 hours ago".
 * Returns `justNow` for anything under a minute (and for invalid input).
 */
export function timeAgo(iso: string, lang: 'id' | 'en', justNow: string, now = Date.now()): string {
  const then = Date.parse(iso)
  if (Number.isNaN(then)) return justNow
  const sec = Math.round((then - now) / 1000)
  if (Math.abs(sec) < 60) return justNow
  const rtf = new Intl.RelativeTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', { numeric: 'auto' })
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['week', 604_800],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ]
  for (const [unit, size] of units) {
    if (Math.abs(sec) >= size) return rtf.format(Math.round(sec / size), unit)
  }
  return justNow
}

/** Server-side label for timestamps that are stored as display strings (WIB). */
export function formatDateTimeWIB(d = new Date()): string {
  return d.toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: APP_TIME_ZONE,
  })
}

export function formatDateWIB(d = new Date()): string {
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: APP_TIME_ZONE })
}

/* ---------------- Events & service schedule (all in WIB) ---------------- */

const WIB_OFFSET_MS = 7 * 3_600_000
/** Events without an explicit end are treated as lasting this long (used for "upcoming"/"ongoing"). */
export const DEFAULT_EVENT_HOURS = 3

const locale = (lang: 'id' | 'en') => (lang === 'id' ? 'id-ID' : 'en-US')

/** "2026-12-19T17:00" (WIB wall clock) → ISO UTC string. */
export function wibToIso(local: string): string {
  const d = new Date(`${local}:00+07:00`)
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid WIB datetime: ${local}`)
  return d.toISOString()
}

/** ISO → "YYYY-MM-DDTHH:mm" in WIB (value for <input type="datetime-local">). */
export function isoToWibInput(iso: string): string {
  return new Date(Date.parse(iso) + WIB_OFFSET_MS).toISOString().slice(0, 16)
}

/** Next weekly service: Sunday 09:30 WIB (= Sunday 02:30 UTC), strictly after `now`. */
export function nextSundayServiceMs(now = Date.now()): number {
  const n = new Date(now)
  const d = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 2, 30, 0))
  d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7))
  if (d.getTime() <= now) d.setUTCDate(d.getUTCDate() + 7)
  return d.getTime()
}

export function eventEndMs(e: { startsAt: string; endsAt: string | null }): number {
  return e.endsAt ? Date.parse(e.endsAt) : Date.parse(e.startsAt) + DEFAULT_EVENT_HOURS * 3_600_000
}

export type EventStatus = 'upcoming' | 'ongoing' | 'past'
export function eventStatus(e: { startsAt: string; endsAt: string | null }, now = Date.now()): EventStatus {
  if (now >= eventEndMs(e)) return 'past'
  return now >= Date.parse(e.startsAt) ? 'ongoing' : 'upcoming'
}

/** "Sab, 19 Des 2026" · multi-day: "2–4 Jan 2027". */
export function formatEventDate(e: { startsAt: string; endsAt: string | null }, lang: 'id' | 'en'): string {
  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric', timeZone: APP_TIME_ZONE }
  const start = new Date(e.startsAt)
  if (e.endsAt) {
    const end = new Date(e.endsAt)
    const sameDay = new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIME_ZONE }).format(start) ===
      new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIME_ZONE }).format(end)
    if (!sameDay) return new Intl.DateTimeFormat(locale(lang), opts).formatRange(start, end)
  }
  return new Intl.DateTimeFormat(locale(lang), { ...opts, weekday: 'short' }).format(start)
}

/** "17.00 WIB" / "5:00 PM WIB". */
export function formatEventTime(iso: string, lang: 'id' | 'en'): string {
  return `${new Intl.DateTimeFormat(locale(lang), { hour: '2-digit', minute: '2-digit', timeZone: APP_TIME_ZONE }).format(new Date(iso))} WIB`
}

/** Google Calendar "add event" link. */
export function googleCalendarUrl(e: { title: string; desc: string; place: string; startsAt: string; endsAt: string | null }): string {
  const fmt = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    details: e.desc,
    location: e.place,
    dates: `${fmt(Date.parse(e.startsAt))}/${fmt(eventEndMs(e))}`,
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

/** Today's calendar date in WIB as "YYYY-MM-DD". */
export function todayWIB(now = Date.now()): string {
  return new Date(now + WIB_OFFSET_MS).toISOString().slice(0, 10)
}

/** "YYYY-MM-DD" (a WIB calendar date) → "Jumat, 21 Nov 2026" / "Friday, Nov 21, 2026". */
export function formatDayLong(ymd: string, lang: 'id' | 'en'): string {
  return new Intl.DateTimeFormat(locale(lang), { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: APP_TIME_ZONE })
    .format(new Date(`${ymd}T12:00:00+07:00`))
}

/** "18:30" → "18.30" in Indonesian, unchanged in English. */
export function formatClock(hhmm: string, lang: 'id' | 'en'): string {
  return lang === 'id' ? hhmm.replace(':', '.') : hhmm
}
