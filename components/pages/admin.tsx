'use client'
import { useEffect, useState } from 'react'
import { Cake, Flag, HandHeart, Lock, MessageCircle, QrCode, Users } from 'lucide-react'
import { ROLES, type Member } from '@/lib/data'
import { useAuth, useCommunity, useSettings } from '@/lib/store'
import { Avatar, Card, ConfirmDialog, GlassNavLink, PageTitle, RoleBadge } from '../ui-kit'

function getUpcomingBirthdays(members: Member[]) {
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return members
    .map((m) => {
      const [mm, dd] = m.bday.split('-').map(Number)
      if (!mm || !dd) return null
      let next = new Date(now.getFullYear(), mm - 1, dd)
      if (next.getTime() < startOfToday) next = new Date(now.getFullYear() + 1, mm - 1, dd)
      return { m, mm, dd, diff: next.getTime() - startOfToday }
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.diff - b.diff)
    .slice(0, 5)
}

export function AdminPage() {
  const { t } = useSettings()
  const { isStaff, members, setMemberRole, adminOverview, meId } = useAuth()
  const { prayers, deletePrayer } = useCommunity()
  const [bdays, setBdays] = useState<ReturnType<typeof getUpcomingBirthdays>>([])
  const [toDelete, setToDelete] = useState<number | null>(null)
  useEffect(() => {
    setBdays(getUpcomingBirthdays(members))
  }, [members])

  if (!isStaff)
    return (
      <Card className="mx-auto max-w-md text-center">
        <Lock className="mx-auto size-10 text-muted" />
        <h1 className="mt-3 text-2xl">{t('admin_only')}</h1>
        <GlassNavLink href="/" className="mt-4" tint="tangerine">{t('nav_home')}</GlassNavLink>
      </Card>
    )
  const stats = [
    { Icon: Users, v: members.length, l: t('stat_members'), c: 'text-cobalt' },
    { Icon: HandHeart, v: prayers.length, l: t('stat_prayers'), c: 'text-tangerine' },
    { Icon: MessageCircle, v: prayers.reduce((a, p) => a + p.comments.length, 0), l: t('stat_comments'), c: 'text-mint' },
    { Icon: QrCode, v: adminOverview?.attendedThisWeek ?? 0, l: t('stat_attend'), c: 'text-amber' },
  ]
  const reports = adminOverview?.reports ?? []
  return (
    <div className="rise">
      <PageTitle title={t('nav_admin')} sub={t('admin_sub')} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ Icon, v, l, c }) => (
          <Card key={l}><Icon className={`size-6 ${c}`} /><p className="mt-2 font-heading text-4xl font-extrabold">{v}</p><p className="text-sm text-muted">{l}</p></Card>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="grid content-start gap-5 lg:col-span-4">
          <Card>
            <h2 className="mb-3 flex items-center gap-2 text-xl"><Cake className="size-5 text-tangerine" />{t('birthdays')}</h2>
            <ul className="space-y-3">
              {bdays.map(({ m, dd, mm }) => (
                <li key={m.id} className="flex items-center gap-3"><Avatar i={m.avatar} size={36} /><span className="font-semibold">{m.name}</span><span className="ml-auto text-sm text-muted">{dd}/{mm}</span></li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="mb-3 flex items-center gap-2 text-xl"><Flag className="size-5 text-rose-500" />{t('reports_title')}</h2>
            {reports.length === 0 ? (
              <p className="text-sm text-muted">{t('no_reports')}</p>
            ) : (
              <ul className="space-y-3">
                {reports.map((r) => (
                  <li key={r.id} className="rounded-2xl bg-canvas p-3 text-sm">
                    <p className="font-semibold">{r.reporterName}</p>
                    <p className="mt-1 line-clamp-2 text-muted">{r.prayerText}</p>
                    <p className="mt-1 text-xs text-muted">{t('reason')}: {r.reason}</p>
                    <button onClick={() => setToDelete(r.prayerId)} className="mt-2 text-xs font-semibold text-rose-500 underline">{t('moderate')}</button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <Card className="lg:col-span-8">
          <h2 className="mb-1 text-xl">{t('role_manager')}</h2>
          <p className="mb-4 text-sm text-muted">{t('role_manager_sub')}</p>
          <ul className="divide-y divide-line">
            {members.map((m) => (
              <li key={m.id} className="flex flex-col gap-2 py-3 lg:flex-row lg:items-center">
                <div className="flex min-w-48 items-center gap-3"><Avatar i={m.avatar} size={36} /><div><p className="font-semibold">{m.name}</p><RoleBadge role={m.role} /></div></div>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${t('role_manager')} ${m.name}`}>
                  {ROLES.filter((r) => r.key !== 'guest').map((r) => (
                    <button key={r.key} aria-pressed={m.role === r.key} disabled={m.id === meId} title={m.id === meId ? t('cant_change_own_role') : undefined} onClick={() => setMemberRole(m.id, r.key)} className="rounded-full px-3 py-1 text-xs font-semibold transition hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                      style={{ background: m.role === r.key ? r.color : `color-mix(in oklab, ${r.color} 14%, transparent)`, color: m.role === r.key ? (['#F59E0B', '#10B981'].includes(r.color) ? '#18181B' : '#fff') : 'inherit' }}>
                      {t('role_' + r.key)}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={t('delete_confirm_title')}
        message={t('delete_confirm_desc')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        onConfirm={() => (toDelete !== null ? deletePrayer(toDelete) : undefined)}
      />
    </div>
  )
}
