'use client'
import { useEffect, useState } from 'react'
import { Cake, Check, ChevronRight, Copy, Flag, HandHeart, KeyRound, Lock, MessageCircle, Plus, QrCode, Users, UsersRound } from 'lucide-react'
import { ROLES, type Member } from '@/lib/data'
import { useAuth, useCommunity, useSay, useSettings } from '@/lib/store'
import { Avatar, Card, ConfirmDialog, GlassButton, GlassNavLink, Modal, PageTitle, RoleBadge, inputCls } from '../ui-kit'
import Link from 'next/link'
import { GroupForm, scheduleText } from './group'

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
  const { isStaff, members, setMemberRole, adminOverview, meId, createResetLink } = useAuth()
  const { prayers, deletePrayer } = useCommunity()
  const [bdays, setBdays] = useState<ReturnType<typeof getUpcomingBirthdays>>([])
  const [toDelete, setToDelete] = useState<number | null>(null)
  const [resetFor, setResetFor] = useState<Member | null>(null)
  const [resetLink, setResetLink] = useState<{ url: string; expiresAt: string; name: string } | null>(null)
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
        <div className="grid content-start gap-5 lg:col-span-8">
        <GroupsCard />
        <Card>
          <h2 className="mb-1 text-xl">{t('role_manager')}</h2>
          <p className="mb-4 text-sm text-muted">{t('role_manager_sub')}</p>
          <ul className="divide-y divide-line">
            {members.map((m) => (
              <li key={m.id} className="flex flex-col gap-2 py-3 lg:flex-row lg:items-center">
                <div className="flex min-w-48 items-center gap-3"><Avatar i={m.avatar} size={36} /><div><p className="font-semibold">{m.name}</p><RoleBadge role={m.role} /></div></div>
                <div className="flex flex-1 flex-wrap gap-1.5" role="group" aria-label={`${t('role_manager')} ${m.name}`}>
                  {ROLES.filter((r) => r.key !== 'guest').map((r) => (
                    <button key={r.key} aria-pressed={m.role === r.key} disabled={m.id === meId} title={m.id === meId ? t('cant_change_own_role') : undefined} onClick={() => setMemberRole(m.id, r.key)} className="rounded-full px-3 py-1 text-xs font-semibold transition hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                      style={{ background: m.role === r.key ? r.color : `color-mix(in oklab, ${r.color} 14%, transparent)`, color: m.role === r.key ? (['#F59E0B', '#10B981'].includes(r.color) ? '#18181B' : '#fff') : 'inherit' }}>
                      {t('role_' + r.key)}
                    </button>
                  ))}
                </div>
                {m.id !== meId && (
                  <button
                    onClick={() => setResetFor(m)}
                    className="inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-semibold text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-ink lg:self-auto"
                    aria-label={`${t('reset_password')} ${m.name}`}
                  >
                    <KeyRound className="size-3.5" />{t('reset_password')}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Card>
        </div>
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
      <ConfirmDialog
        open={resetFor !== null}
        onClose={() => setResetFor(null)}
        title={`${t('reset_password')}: ${resetFor?.name ?? ''}`}
        message={t('reset_confirm_desc')}
        confirmLabel={t('reset_create_link')}
        cancelLabel={t('cancel')}
        tint="cobalt"
        onConfirm={async () => {
          if (!resetFor) return
          const link = await createResetLink(resetFor.id)
          if (link) setResetLink(link)
        }}
      />
      <ResetLinkModal link={resetLink} onClose={() => setResetLink(null)} />
    </div>
  )
}

function ResetLinkModal({ link, onClose }: { link: { url: string; expiresAt: string; name: string } | null; onClose: () => void }) {
  const { t, lang } = useSettings()
  const say = useSay()
  const [copied, setCopied] = useState(false)
  useEffect(() => { setCopied(false) }, [link?.url])
  if (!link) return null
  const until = new Date(link.expiresAt).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })
  const copy = async () => {
    try { await navigator.clipboard.writeText(link.url); setCopied(true); say(t('link_copied')) } catch { /* clipboard blocked: user can select the field */ }
  }
  return (
    <Modal open onClose={onClose} title={`${t('reset_link_for')} ${link.name}`}>
      <p className="mb-3 text-sm text-muted">{t('reset_link_desc')}</p>
      <label className="mb-1.5 block text-sm font-medium text-muted" htmlFor="reset-url">{t('reset_link')}</label>
      <input id="reset-url" readOnly value={link.url} onFocus={(e) => e.currentTarget.select()} className={`${inputCls} font-mono text-sm`} />
      <p className="mt-2 text-xs text-muted">{t('valid_until')} {until} WIB · {t('one_time_use')}</p>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <GlassButton variant="soft" tint="stone" onClick={onClose}>{t('close')}</GlassButton>
        <GlassButton variant="flat" tint="cobalt" onClick={() => void copy()}>
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? t('copied_short') : t('copy_link')}
        </GlassButton>
      </div>
    </Modal>
  )
}

function GroupsCard() {
  const { t, lang } = useSettings()
  const { members } = useAuth()
  const { groups } = useCommunity()
  const [creating, setCreating] = useState(false)
  const unassigned = members.filter((m) => m.groupId === null).length
  return (
    <Card>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-xl"><UsersRound className="size-5 text-cobalt" />{t('groups_title')}</h2>
        <GlassButton size="sm" variant="flat" tint="cobalt" onClick={() => setCreating(true)}><Plus className="size-4" />{t('create_group')}</GlassButton>
      </div>
      <p className="mb-4 text-sm text-muted">{unassigned} {t('members_without_group')}</p>
      {groups.length === 0 && <p className="text-sm text-muted">{t('no_groups')}</p>}
      <ul className="divide-y divide-line">
        {groups.map((g) => {
          const leader = members.find((m) => m.id === g.leaderId)
          return (
            <li key={g.id}>
              <Link href={`/group/${g.id}`} className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-3 hover:bg-canvas">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{g.name}</p>
                  <p className="truncate text-sm text-muted">{leader ? leader.name : t('no_leader')} · {g.memberIds.length} {t('members_count')} · {scheduleText(g, t, lang)}</p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted" />
              </Link>
            </li>
          )
        })}
      </ul>
      <GroupForm group={null} open={creating} onClose={() => setCreating(false)} />
    </Card>
  )
}
