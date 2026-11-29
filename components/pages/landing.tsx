'use client'
import { BookOpen, HandHeart, Lock, LogIn, Music, QrCode, UserPlus } from 'lucide-react'
import { useSettings } from '@/lib/store'
import { Card, GlassNavLink } from '../ui-kit'

const FEATURES = [
  { k: 'prayer', Icon: HandHeart, color: 'text-tangerine', bg: 'bg-tangerine/15' },
  { k: 'attend', Icon: QrCode, color: 'text-mint', bg: 'bg-mint/15' },
  { k: 'worship', Icon: Music, color: 'text-cobalt', bg: 'bg-cobalt/15' },
  { k: 'word', Icon: BookOpen, color: 'text-amber', bg: 'bg-amber/20' },
] as const

const SCHEDULE = [
  ['day_sun', '09.30', 'sched_sun'],
  ['day_wed', '18.30', 'sched_wed'],
  ['day_fri', '19.00', 'sched_fri'],
  ['day_sat', '16.00', 'sched_sat'],
] as const

/** Public landing page (/welcome). Static content only — no community data is shown to signed-out visitors. */
export function LandingPage() {
  const { t } = useSettings()
  return (
    <div className="rise grid gap-10 md:gap-14">
      <section className="grid items-center gap-8 md:grid-cols-12">
        <div className="md:col-span-7">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-tangerine">{t('landing_eyebrow')}</p>
          <h1 className="text-4xl text-balance md:text-6xl">{t('landing_title')}</h1>
          <p className="mt-4 max-w-xl text-lg text-muted text-pretty">{t('home_sub')}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <GlassNavLink href="/login" size="lg" tint="tangerine"><LogIn className="size-5" />{t('sign_in')}</GlassNavLink>
            <GlassNavLink href="/register" size="lg" tint="cobalt" variant="soft"><UserPlus className="size-5" />{t('landing_cta_register')}</GlassNavLink>
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted"><Lock className="size-4 shrink-0" />{t('landing_members_only')}</p>
        </div>
        <Card className="md:col-span-5">
          <p className="mb-3 text-sm font-semibold text-muted">{t('vision')}</p>
          <blockquote className="text-xl leading-relaxed text-pretty">&ldquo;{t('vision_text')}&rdquo;</blockquote>
          <p className="mt-3 font-heading font-bold">{t('vision_verse').split(' — ')[0]}</p>
        </Card>
      </section>

      <section aria-labelledby="features">
        <h2 id="features" className="mb-4 text-2xl">{t('feat_title')}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ k, Icon, color, bg }) => (
            <Card key={k}>
              <span className={`grid size-12 place-items-center rounded-2xl ${bg}`}><Icon className={`size-6 ${color}`} /></span>
              <h3 className="mt-4 text-lg">{t('feat_' + k)}</h3>
              <p className="mt-1 text-sm text-muted text-pretty">{t('feat_' + k + '_d')}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-12">
        <Card className="md:col-span-5">
          <h2 className="mb-3 text-2xl">{t('schedule')}</h2>
          <ul className="divide-y divide-line">
            {SCHEDULE.map(([d, h, k]) => (
              <li key={d} className="flex items-center justify-between py-3">
                <span><b>{t(d)}</b><br /><span className="text-sm text-muted">{t(k)}</span></span>
                <span className="font-heading text-lg font-extrabold">{h}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="flex flex-col justify-center md:col-span-7">
          <h2 className="text-2xl text-balance">{t('landing_join_title')}</h2>
          <p className="mt-2 text-muted text-pretty">{t('register_note')}</p>
          <div className="mt-5">
            <GlassNavLink href="/register" tint="mint"><UserPlus className="size-4" />{t('landing_cta_register')}</GlassNavLink>
          </div>
        </Card>
      </section>
    </div>
  )
}
