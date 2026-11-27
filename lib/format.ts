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
