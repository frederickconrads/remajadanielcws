'use client'
import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, CalendarDays, CalendarPlus, Clock, ExternalLink, ImageIcon, MapPin, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { AVATAR_COLORS, type EventT } from '@/lib/data'
import { eventStatus, formatEventDate, formatEventTime, googleCalendarUrl, isoToWibInput, wibToIso, type EventStatus } from '@/lib/format'
import { useNow } from '@/lib/hooks'
import { useAuth, useCommunity, useSettings } from '@/lib/store'
import { Avatar, Card, Field, GlassButton, GlassLink, Modal, PageTitle, Pills, RoleBadge, inputCls } from '../ui-kit'

const STATUS_STYLE: Record<EventStatus, string> = {
  upcoming: 'bg-mint/20',
  ongoing: 'bg-tangerine/25',
  past: 'bg-stone-500/15',
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const { t } = useSettings()
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status]}`}>
      {status === 'ongoing' && <span className="size-1.5 animate-pulse rounded-full bg-tangerine" aria-hidden />}
      {t('status_' + status)}
    </span>
  )
}

/** Upcoming/ongoing first (soonest first), then past (most recent first). */
function sortEvents(list: EventT[], now: number) {
  const live = list.filter((e) => eventStatus(e, now) !== 'past').sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
  const past = list.filter((e) => eventStatus(e, now) === 'past').sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
  return [...live, ...past]
}

export function EventsPage({ eventId = null }: { eventId?: number | null }) {
  const router = useRouter()
  const { t, lang } = useSettings()
  const { EVENTS, rsvp, toggleRsvp } = useCommunity()
  const { isStaff } = useAuth()
  const now = useNow()
  const [f, setF] = useState<'all' | 'up' | 'past'>('all')
  /** null = closed, 'new' = create, EventT = edit */
  const [form, setForm] = useState<EventT | 'new' | null>(null)
  const sel = eventId !== null ? EVENTS.find((e) => e.id === eventId) : undefined
  const list = sortEvents(EVENTS, now).filter((e) => {
    if (f === 'all') return true
    const past = eventStatus(e, now) === 'past'
    return f === 'past' ? past : !past
  })
  const selStatus = sel ? eventStatus(sel, now) : null
  return (
    <div className="rise">
      <PageTitle title={t('nav_events')} sub={t('events_sub')} action={isStaff && (
        <GlassButton size="lg" tint="cobalt" onClick={() => setForm('new')}><Plus className="size-5" />{t('add_event')}</GlassButton>
      )} />
      <div className="mb-5"><Pills value={f} onChange={setF} items={[{ k: 'all', label: t('cat_all') }, { k: 'up', label: t('upcoming') }, { k: 'past', label: t('past') }]} /></div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {list.map((e) => (
          <Link key={e.id} href={`/events/${e.id}`} className="rounded-3xl border border-line bg-surface p-5 text-left transition hover:-translate-y-0.5 hover:border-tangerine">
            <EventStatusBadge status={eventStatus(e, now)} />
            <h3 className="mt-3 text-xl text-balance">{e.title}</h3>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
              <CalendarDays className="size-4 shrink-0" />
              <time dateTime={e.startsAt}>{formatEventDate(e, lang)}{e.endsAt ? '' : ` · ${formatEventTime(e.startsAt, lang)}`}</time>
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><MapPin className="size-4 shrink-0" />{e.place}</p>
          </Link>
        ))}
        {list.length === 0 && <p className="text-muted">{f === 'up' ? t('no_upcoming') : t('no_results')}</p>}
      </div>
      <Modal open={!!sel} onClose={() => router.push('/events')} title={sel?.title ?? ''} wide>
        {sel && selStatus && (
          <>
            <div className="mb-3 flex items-center justify-between gap-3">
              <EventStatusBadge status={selStatus} />
              {isStaff && (
                <GlassButton size="sm" variant="soft" tint="stone" onClick={() => { setForm(sel); router.push('/events') }}>
                  <Pencil className="size-4" />{t('edit_event')}
                </GlassButton>
              )}
            </div>
            {sel.desc && <p className="mb-4 whitespace-pre-line leading-relaxed">{sel.desc}</p>}
            <div className="mb-4 grid gap-2 text-sm sm:grid-cols-3">
              <p className="flex items-center gap-2"><CalendarDays className="size-4 shrink-0 text-tangerine" /><time dateTime={sel.startsAt}>{formatEventDate(sel, lang)}</time></p>
              <p className="flex items-center gap-2"><Clock className="size-4 shrink-0 text-tangerine" />{formatEventTime(sel.startsAt, lang)}{sel.endsAt ? ` – ${formatEventTime(sel.endsAt, lang)}` : ''}</p>
              <p className="flex items-center gap-2"><Users className="size-4 shrink-0 text-tangerine" />{sel.going} {t('going')}</p>
            </div>
            <div className="mb-5 flex flex-wrap gap-2">
              <GlassLink href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sel.place)}`} target="_blank" rel="noopener noreferrer" tint="cobalt">
                <MapPin className="size-4" />{t('open_maps')}<ExternalLink className="size-4" />
              </GlassLink>
              {selStatus !== 'past' && (
                <>
                  <GlassButton tint="mint" variant={rsvp.includes(sel.id) ? 'solid' : 'soft'} onClick={() => void toggleRsvp(sel.id)} aria-pressed={rsvp.includes(sel.id)}>
                    {rsvp.includes(sel.id) ? t('rsvp_yes') : t('rsvp')}
                  </GlassButton>
                  <GlassLink href={googleCalendarUrl(sel)} target="_blank" rel="noopener noreferrer" tint="amber" variant="soft">
                    <CalendarPlus className="size-4" />{t('add_calendar')}
                  </GlassLink>
                </>
              )}
            </div>
            <h3 className="mb-2 text-lg">{t('gallery')}</h3>
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <div key={k} className="grid aspect-square place-items-center rounded-2xl" style={{ background: `color-mix(in oklab, ${AVATAR_COLORS[(sel.id + k) % 12]} 25%, var(--card))` }}>
                  <ImageIcon className="size-6 text-muted" aria-label={`${t('photo')} ${k + 1}`} />
                </div>
              ))}
            </div>
          </>
        )}
      </Modal>
      {isStaff && (
        <EventForm
          event={form === 'new' ? null : form}
          open={form !== null}
          onClose={() => setForm(null)}
          onSaved={(id) => { setForm(null); if (id) router.push(`/events/${id}`) }}
          onDeleted={() => { setForm(null); router.push('/events') }}
        />
      )}
    </div>
  )
}

/** Staff form to create or edit an event. Times are entered and shown in WIB, whatever the device timezone. */
function EventForm({ event, open, onClose, onSaved, onDeleted }: {
  event: EventT | null
  open: boolean
  onClose: () => void
  onSaved: (id?: number) => void
  onDeleted: () => void
}) {
  const { t } = useSettings()
  const { saveEvent, deleteEvent } = useCommunity()
  const [title, setTitle] = useState('')
  const [place, setPlace] = useState('')
  const [desc, setDesc] = useState('')
  const [start, setStart] = useState('')
  const [hasEnd, setHasEnd] = useState(false)
  const [end, setEnd] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Load the event (or blank values) each time the form opens.
  useEffect(() => {
    if (!open) return
    setTitle(event?.title ?? '')
    setPlace(event?.place ?? '')
    setDesc(event?.desc ?? '')
    setStart(event ? isoToWibInput(event.startsAt) : '')
    setHasEnd(Boolean(event?.endsAt))
    setEnd(event?.endsAt ? isoToWibInput(event.endsAt) : '')
    setError('')
    setBusy(false)
    setConfirmDelete(false)
  }, [open, event])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    let startsAt: string
    let endsAt: string | null = null
    try {
      startsAt = wibToIso(start)
      if (hasEnd) endsAt = wibToIso(end)
    } catch {
      setError(t('event_time_invalid'))
      return
    }
    if (endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) { setError(t('event_end_before_start')); return }
    setBusy(true)
    setError('')
    const res = await saveEvent({ id: event?.id, title: title.trim(), place: place.trim(), desc: desc.trim(), startsAt, endsAt })
    setBusy(false)
    if (res.ok) onSaved(event?.id)
    else setError(res.error)
  }

  const remove = async () => {
    if (!event || busy) return
    setBusy(true)
    const ok = await deleteEvent(event.id)
    setBusy(false)
    if (ok) onDeleted()
  }

  return (
    <Modal open={open} onClose={() => !busy && onClose()} title={event ? t('edit_event') : t('add_event')} wide>
      {error && (
        <p role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />{error}
        </p>
      )}
      <form onSubmit={submit}>
        <Field label={t('event_title')}>
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} disabled={busy} />
        </Field>
        <Field label={t('event_place')}>
          <input className={inputCls} value={place} onChange={(e) => setPlace(e.target.value)} required maxLength={160} disabled={busy} placeholder="Gereja Daniel, Aula Lantai 2" />
        </Field>
        <Field label={t('event_desc')}>
          <textarea className={inputCls} rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={2000} disabled={busy} />
        </Field>

        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field label={t('event_starts')}>
            <input type="datetime-local" className={inputCls} value={start} onChange={(e) => setStart(e.target.value)} required disabled={busy} />
          </Field>
          {hasEnd && (
            <Field label={t('event_ends')}>
              <input type="datetime-local" className={inputCls} value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} required disabled={busy} />
            </Field>
          )}
        </div>
        <label className="mb-2 flex items-center gap-2.5 text-sm">
          <input type="checkbox" className="size-4 accent-tangerine" checked={hasEnd} onChange={(e) => { setHasEnd(e.target.checked); if (!e.target.checked) setEnd('') }} disabled={busy} />
          {t('event_has_end')}
        </label>
        <p className="mb-5 text-xs text-muted">{t('event_time_hint')}</p>

        <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {event && !confirmDelete && (
              <GlassButton variant="soft" tint="rose" onClick={() => setConfirmDelete(true)} disabled={busy}>
                <Trash2 className="size-4" />{t('delete_event')}
              </GlassButton>
            )}
            {event && confirmDelete && (
              <div role="group" aria-label={t('delete_event_title')} className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">{t('delete_event_title')}</span>
                <GlassButton size="sm" variant="soft" tint="stone" onClick={() => setConfirmDelete(false)} disabled={busy}>{t('cancel')}</GlassButton>
                <GlassButton size="sm" variant="flat" tint="rose" onClick={() => void remove()} disabled={busy}>{t('delete_event_yes')}</GlassButton>
              </div>
            )}
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <GlassButton variant="soft" tint="stone" onClick={onClose} disabled={busy}>{t('cancel')}</GlassButton>
            <GlassButton type="submit" variant="flat" tint="cobalt" disabled={busy}>{busy ? t('processing') : t('save')}</GlassButton>
          </div>
        </div>
        {event && confirmDelete && event.going > 0 && <p className="mt-2 text-xs text-muted">{t('delete_event_desc')}</p>}
      </form>
    </Modal>
  )
}

export function AboutPage() {
  const { t } = useSettings()
  const { members } = useAuth()
  const sched = [['day_sun', '09.30', 'sched_sun'], ['day_wed', '18.30', 'sched_wed'], ['day_fri', '19.00', 'sched_fri'], ['day_sat', '16.00', 'sched_sat']]
  const team = members.filter((m) => ['team', 'admin', 'mentor'].includes(m.role))
  return (
    <div className="rise">
      <PageTitle title={t('nav_about')} sub={t('about_sub')} />
      <div className="grid gap-5 md:grid-cols-12">
        <Card className="md:col-span-7">
          <h2 className="mb-2 text-2xl">{t('vision')}</h2>
          <p className="text-lg leading-relaxed text-pretty">{t('vision_text')}</p>
          <p className="mt-4 text-muted">{t('vision_verse')}</p>
        </Card>
        <Card className="md:col-span-5">
          <h2 className="mb-3 text-2xl">{t('schedule')}</h2>
          <ul className="divide-y divide-line">
            {sched.map(([d, h, k]) => (
              <li key={d} className="flex items-center justify-between py-3"><span><b>{t(d)}</b><br /><span className="text-sm text-muted">{t(k)}</span></span><span className="font-heading text-lg font-extrabold">{h}</span></li>
            ))}
          </ul>
        </Card>
        <Card className="md:col-span-12">
          <h2 className="mb-4 text-2xl">{t('ministry_team')}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((m) => (
              <div key={m.id} className="flex items-center gap-3 rounded-2xl bg-canvas p-3"><Avatar i={m.avatar} size={48} /><div><p className="font-semibold">{m.name}</p><RoleBadge role={m.role} /></div></div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
