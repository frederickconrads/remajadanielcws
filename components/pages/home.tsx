'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bookmark, CalendarDays, Check, ChevronRight, Copy, MapPin, Music, QrCode } from 'lucide-react'
import type { EventT } from '@/lib/data'
import { eventStatus, formatEventDate, formatEventTime, nextSundayServiceMs } from '@/lib/format'
import { useNow } from '@/lib/hooks'
import { useAuth, useCommunity, useSay, useSettings } from '@/lib/store'
import { Card, GlassButton, GlassNavLink, RoleBadge } from '../ui-kit'

/** What the home countdown points at: the soonest of (next event start, next weekly Sunday service). */
function nextUp(events: EventT[], now: number): { kind: 'event'; event: EventT; at: number } | { kind: 'service'; at: number } {
  const sunday = nextSundayServiceMs(now)
  const next = events
    .filter((e) => Date.parse(e.startsAt) > now)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0]
  if (next && Date.parse(next.startsAt) <= sunday) return { kind: 'event', event: next, at: Date.parse(next.startsAt) }
  return { kind: 'service', at: sunday }
}

function Countdown({ target, now }: { target: number; now: number }) {
  const { t } = useSettings()
  const s = Math.max(0, Math.floor((target - now) / 1000))
  const parts = [
    [Math.floor(s / 86400), t('days')],
    [Math.floor((s % 86400) / 3600), t('hours')],
    [Math.floor((s % 3600) / 60), t('minutes')],
    [s % 60, t('seconds')],
  ] as const
  return (
    <div className="grid grid-cols-4 gap-2" role="timer" aria-label={t('countdown')}>
      {parts.map(([n, l]) => (
        <div key={l} className="rounded-2xl bg-canvas px-2 py-3 text-center">
          <div className="font-heading text-3xl font-extrabold tabular-nums md:text-4xl">{String(n).padStart(2, '0')}</div>
          <div className="text-xs text-muted">{l}</div>
        </div>
      ))}
    </div>
  )
}

export function HomePage() {
  const { t, lang } = useSettings()
  const { role, name, checkedIn, streak } = useAuth()
  const { VERSES, bookmarks, toggleBookmark, EVENTS, songs } = useCommunity()
  const say = useSay()
  const now = useNow(1000)
  const target = nextUp(EVENTS, now)
  const [copied, setCopied] = useState(false)
  const [vi, setVi] = useState(0)
  useEffect(() => {
    setVi(new Date().getDate() % VERSES.length)
  }, [VERSES.length])
  const v = VERSES[vi]
  const text = lang === 'id' ? v.id : v.en
  const copy = async () => {
    try { await navigator.clipboard.writeText(`"${text}" — ${v.ref}`) } catch { /* clipboard may be blocked in iframes */ }
    setCopied(true); say(t('copied')); setTimeout(() => setCopied(false), 2000)
  }
  const up = EVENTS
    .filter((e) => eventStatus(e, now) !== 'past')
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    .slice(0, 2)
  const song = songs[0]
  return (
    <div className="rise grid gap-5 md:grid-cols-12">
      <section className="md:col-span-12">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl text-balance md:text-5xl">{role === 'guest' ? t('greet_guest') : `${t('greet')}, ${name}`}</h1>
          <RoleBadge role={role} />
        </div>
        <p className="mt-2 max-w-2xl text-muted md:text-lg">{t('home_sub')}</p>
      </section>

      <Card className="md:col-span-7">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-muted"><CalendarDays className="size-4" />{target.kind === 'event' ? t('next_event') : t('next_service')}</div>
        {target.kind === 'event' ? (
          <Link href={`/events/${target.event.id}`} className="mb-4 block hover:text-tangerine">
            <h2 className="text-2xl text-balance md:text-3xl">{target.event.title}</h2>
            <p className="mt-1 text-sm text-muted">{formatEventDate(target.event, lang)} · {formatEventTime(target.event.startsAt, lang)}</p>
          </Link>
        ) : (
          <h2 className="mb-4 text-2xl md:text-3xl">{t('sunday_service')}</h2>
        )}
        <Countdown target={target.at} now={now} />
        <p className="mt-3 flex items-center gap-1.5 text-sm text-muted"><MapPin className="size-4" />{target.kind === 'event' ? target.event.place : t('service_place')}</p>
      </Card>

      <Card className="md:col-span-5">
        <div className="mb-3 text-sm font-semibold text-muted">{t('verse_day')}</div>
        <blockquote className="text-lg leading-relaxed text-pretty">&ldquo;{text}&rdquo;</blockquote>
        <p className="mt-2 font-heading font-bold">{v.ref}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <GlassButton size="sm" tint="cobalt" onClick={copy}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? t('copied') : t('copy_verse')}</GlassButton>
          <GlassButton size="sm" tint="amber" variant={bookmarks.includes(vi) ? 'solid' : 'soft'} onClick={() => toggleBookmark(vi)}>
            <Bookmark className={`size-4 ${bookmarks.includes(vi) ? 'fill-current' : ''}`} />{bookmarks.includes(vi) ? t('bookmarked') : t('bookmark')}
          </GlassButton>
        </div>
      </Card>

      <Card className="flex flex-col justify-between gap-4 md:col-span-12 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mint/20"><QrCode className="size-6 text-mint" /></span>
          <div>
            <h3 className="text-lg">{checkedIn ? t('checked_banner') : t('checkin_banner')}</h3>
            {role !== 'guest' && <p className="text-sm text-muted">{t('streak')}: {streak} {t('weeks')}</p>}
          </div>
        </div>
        <GlassNavLink href="/attendance" tint="mint">{checkedIn ? t('view_attendance') : t('checkin_now')}<ChevronRight className="size-4" /></GlassNavLink>
      </Card>

      <section className={song ? 'md:col-span-7' : 'md:col-span-12'}>
        <h2 className="mb-3 text-xl">{t('upcoming')}</h2>
        {up.length === 0 && <p className="text-muted">{t('no_upcoming')}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {up.map((e) => (
            <Link key={e.id} href={`/events/${e.id}`} className="rounded-3xl border border-line bg-surface p-5 text-left transition hover:-translate-y-0.5 hover:border-tangerine">
              <p className="text-sm font-semibold text-tangerine"><time dateTime={e.startsAt}>{formatEventDate(e, lang)}</time></p>
              <h3 className="mt-1 text-lg text-balance">{e.title}</h3>
              <p className="mt-2 text-sm text-muted">{formatEventTime(e.startsAt, lang)} · {e.place}</p>
            </Link>
          ))}
        </div>
      </section>

      {song && <section className="md:col-span-5">
        <h2 className="mb-3 text-xl">{t('featured_song')}</h2>
        <Card className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-cobalt/15"><Music className="size-6 text-cobalt" /></span>
            <div>
              <h3 className="text-lg">{song.title}</h3>
              <p className="text-sm text-muted">{song.artist} · {t('key')} {song.key}</p>
            </div>
          </div>
          <GlassNavLink href={`/worship/${song.id}`} size="sm" tint="cobalt">{t('open')}</GlassNavLink>
        </Card>
      </section>}
    </div>
  )
}
