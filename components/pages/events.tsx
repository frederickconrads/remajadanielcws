'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CalendarDays, Clock, ExternalLink, ImageIcon, MapPin, Users } from 'lucide-react'
import { AVATAR_COLORS, type EventT } from '@/lib/data'
import { useAuth, useCommunity, useSettings } from '@/lib/store'
import { Avatar, Card, GlassButton, GlassLink, Modal, PageTitle, Pills, RoleBadge } from '../ui-kit'

export function EventsPage({ eventId = null }: { eventId?: number | null }) {
  const router = useRouter()
  const { t } = useSettings()
  const { EVENTS, rsvp, toggleRsvp } = useCommunity()
  const [f, setF] = useState<'all' | 'up' | 'past'>('all')
  const sel = eventId !== null ? EVENTS.find((e) => e.id === eventId) : undefined
  const list = EVENTS.filter((e) => f === 'all' || (f === 'up' ? e.upcoming : !e.upcoming))
  const going = (e: EventT) => e.going
  return (
    <div className="rise">
      <PageTitle title={t('nav_events')} sub={t('events_sub')} />
      <div className="mb-5"><Pills value={f} onChange={setF} items={[{ k: 'all', label: t('cat_all') }, { k: 'up', label: t('upcoming') }, { k: 'past', label: t('past') }]} /></div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {list.map((e) => (
          <Link key={e.id} href={`/events/${e.id}`} className="rounded-3xl border border-line bg-surface p-5 text-left transition hover:-translate-y-0.5 hover:border-tangerine">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${e.upcoming ? 'bg-mint/20' : 'bg-stone-500/15'}`}>{e.upcoming ? t('upcoming') : t('past')}</span>
            <h3 className="mt-3 text-xl text-balance">{e.title}</h3>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted"><CalendarDays className="size-4" />{e.date} · {e.time}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><MapPin className="size-4" />{e.place}</p>
          </Link>
        ))}
      </div>
      <Modal open={!!sel} onClose={() => router.push('/events')} title={sel?.title ?? ''} wide>
        {sel && (
          <>
            <p className="mb-4 leading-relaxed">{sel.desc}</p>
            <div className="mb-4 grid gap-2 text-sm sm:grid-cols-3">
              <p className="flex items-center gap-2"><CalendarDays className="size-4 text-tangerine" />{sel.date}</p>
              <p className="flex items-center gap-2"><Clock className="size-4 text-tangerine" />{sel.time}</p>
              <p className="flex items-center gap-2"><Users className="size-4 text-tangerine" />{going(sel)} {t('going')}</p>
            </div>
            <div className="mb-5 flex flex-wrap gap-2">
              <GlassLink href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sel.place)}`} target="_blank" rel="noreferrer" tint="cobalt">
                <MapPin className="size-4" />{t('open_maps')}<ExternalLink className="size-4" />
              </GlassLink>
              {sel.upcoming && (
                <GlassButton tint="mint" variant={rsvp.includes(sel.id) ? 'solid' : 'soft'} onClick={() => void toggleRsvp(sel.id)}>
                  {rsvp.includes(sel.id) ? t('rsvp_yes') : t('rsvp')}
                </GlassButton>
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
    </div>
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
