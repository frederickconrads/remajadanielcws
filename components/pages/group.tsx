'use client'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertCircle, CalendarCheck, Check, Clock, MapPin, Megaphone, Pencil, Plus, Send, Trash2, UserMinus, UsersRound,
} from 'lucide-react'
import { DAY_KEYS, PRAYER_CATS, type GroupMeeting, type GroupT, type Member, type Prayer } from '@/lib/data'
import { formatClock, formatDayLong, timeAgo, todayWIB } from '@/lib/format'
import { useAuth, useCommunity, useSettings } from '@/lib/store'
import { Avatar, Card, ConfirmDialog, Field, GlassButton, GlassNavLink, Modal, PageTitle, Pills, RoleBadge, inputCls } from '../ui-kit'
import { PrayerCard } from './prayer'

type T = (k: string) => string

export function scheduleText(g: Pick<GroupT, 'meetingDay' | 'meetingTime'>, t: T, lang: 'id' | 'en'): string {
  if (g.meetingDay === null && !g.meetingTime) return t('schedule_tbd')
  const day = g.meetingDay !== null ? `${t('every')} ${t(DAY_KEYS[g.meetingDay])}` : ''
  const time = g.meetingTime ? `${formatClock(g.meetingTime, lang)} WIB` : ''
  return [day, time].filter(Boolean).join(' · ')
}

function FormError({ message }: { message: string }) {
  if (!message) return null
  return (
    <p role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />{message}
    </p>
  )
}

/* ---------------- Page ---------------- */

export function GroupPage({ groupId = null }: { groupId?: number | null }) {
  const { t, lang } = useSettings()
  const { isStaff, meId, members } = useAuth()
  const { groups, myGroupId } = useCommunity()
  const [tab, setTab] = useState<'news' | 'prayers' | 'meetings'>('news')
  const [editing, setEditing] = useState(false)

  const id = groupId ?? myGroupId
  const g = groups.find((x) => x.id === id)

  if (!g) return <NoGroup notFound={groupId !== null} />

  const canManage = isStaff || g.leaderId === meId
  const leader = members.find((m) => m.id === g.leaderId)

  return (
    <div className="rise">
      <PageTitle
        title={g.name}
        sub={g.description || undefined}
        action={canManage && (
          <GlassButton size="sm" variant="soft" tint="stone" onClick={() => setEditing(true)}><Pencil className="size-4" />{t('edit_group')}</GlassButton>
        )}
      />

      <Card className="mb-5 grid gap-3 sm:grid-cols-3">
        <p className="flex items-center gap-2.5 text-sm"><Clock className="size-4 shrink-0 text-tangerine" />{scheduleText(g, t, lang)}</p>
        <p className="flex items-center gap-2.5 text-sm"><MapPin className="size-4 shrink-0 text-tangerine" />{g.meetingPlace || t('place_tbd')}</p>
        <p className="flex items-center gap-2.5 text-sm">
          <UsersRound className="size-4 shrink-0 text-tangerine" />
          {leader ? <>{t('group_leader')}: <b className="font-semibold">{leader.name}</b></> : t('no_leader')}
        </p>
      </Card>

      <div className="grid gap-5 md:grid-cols-12">
        <div className="md:col-span-5">
          <MembersCard group={g} canManage={canManage} />
        </div>
        <div className="md:col-span-7">
          <Pills value={tab} onChange={setTab} tint="cobalt" items={[
            { k: 'news', label: t('tab_announcements') },
            { k: 'prayers', label: t('tab_group_prayers') },
            { k: 'meetings', label: t('tab_meetings') },
          ]} />
          <div className="mt-4">
            {tab === 'news' && <Announcements group={g} canManage={canManage} />}
            {tab === 'prayers' && <GroupPrayers group={g} />}
            {tab === 'meetings' && <Meetings group={g} canManage={canManage} />}
          </div>
        </div>
      </div>

      {canManage && <GroupForm group={g} open={editing} onClose={() => setEditing(false)} />}
    </div>
  )
}

function NoGroup({ notFound }: { notFound: boolean }) {
  const { t } = useSettings()
  const { isStaff } = useAuth()
  const { groups } = useCommunity()
  return (
    <div className="rise mx-auto max-w-lg">
      <Card className="text-center">
        <UsersRound className="mx-auto size-10 text-muted" />
        <h1 className="mt-3 text-2xl text-balance">{notFound ? t('group_not_found') : t('no_group_title')}</h1>
        {!notFound && <p className="mt-2 text-muted text-pretty">{t('no_group_desc')}</p>}
        {isStaff && (
          <div className="mt-5 text-left">
            {groups.length > 0 && (
              <ul className="mb-4 divide-y divide-line rounded-2xl border border-line">
                {groups.map((g) => (
                  <li key={g.id}>
                    <Link href={`/group/${g.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-canvas">
                      <span className="font-semibold">{g.name}</span>
                      <span className="text-sm text-muted">{g.memberIds.length} {t('members_count')}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <GlassNavLink href="/admin" size="sm" variant="soft" tint="cobalt">{t('manage_groups')}</GlassNavLink>
          </div>
        )}
      </Card>
    </div>
  )
}

/* ---------------- Members ---------------- */

function MembersCard({ group, canManage }: { group: GroupT; canManage: boolean }) {
  const { t } = useSettings()
  const { members, isStaff } = useAuth()
  const { groups, addGroupMember, removeGroupMember } = useCommunity()
  const [pick, setPick] = useState('')
  const [busy, setBusy] = useState(false)
  const [toRemove, setToRemove] = useState<Member | null>(null)

  const inGroup = members
    .filter((m) => m.groupId === group.id)
    .sort((a, b) => Number(b.id === group.leaderId) - Number(a.id === group.leaderId) || a.name.localeCompare(b.name))
  // Leaders can add people without a group; staff can also move people from another group.
  const candidates = members.filter((m) => m.groupId !== group.id && (isStaff || m.groupId === null))
  const groupName = (id: number | null) => groups.find((x) => x.id === id)?.name

  const add = async () => {
    if (!pick || busy) return
    setBusy(true)
    const res = await addGroupMember(group.id, pick)
    setBusy(false)
    if (res.ok) setPick('')
  }

  return (
    <Card>
      <h2 className="mb-3 flex items-center justify-between text-lg">
        {t('group_members')}<span className="text-sm font-semibold text-muted">{inGroup.length}</span>
      </h2>
      <ul className="space-y-1">
        {inGroup.map((m) => (
          <li key={m.id} className="flex items-center gap-3 rounded-2xl px-1 py-1.5">
            <Avatar i={m.avatar} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{m.name}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                {m.id === group.leaderId && <span className="rounded-full bg-tangerine/15 px-2 py-0.5 text-xs font-semibold">{t('group_leader')}</span>}
                <RoleBadge role={m.role} />
              </div>
            </div>
            {canManage && m.id !== group.leaderId && (
              <button
                onClick={() => setToRemove(m)}
                aria-label={`${t('remove_member')} ${m.name}`}
                className="grid size-9 place-items-center rounded-xl text-muted transition-colors hover:bg-canvas hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-ink"
              >
                <UserMinus className="size-4" />
              </button>
            )}
          </li>
        ))}
        {inGroup.length === 0 && <li className="text-sm text-muted">{t('no_results')}</li>}
      </ul>

      {canManage && (
        <div className="mt-4 border-t border-line pt-4">
          <label htmlFor="add-member" className="mb-1.5 block text-sm font-medium text-muted">{t('add_member')}</label>
          <div className="flex gap-2">
            <select id="add-member" className={inputCls} value={pick} onChange={(e) => setPick(e.target.value)} disabled={busy || candidates.length === 0}>
              <option value="">{candidates.length ? t('choose_member') : t('no_candidates')}</option>
              {candidates.map((m) => (
                <option key={m.id} value={m.id}>{m.name}{m.groupId !== null ? ` (${groupName(m.groupId) ?? '—'})` : ''}</option>
              ))}
            </select>
            <GlassButton variant="flat" tint="cobalt" onClick={() => void add()} disabled={!pick || busy} aria-label={t('add_member')}><Plus className="size-4" /></GlassButton>
          </div>
          {isStaff && <p className="mt-1.5 text-xs text-muted">{t('move_member_note')}</p>}
        </div>
      )}

      <ConfirmDialog
        open={toRemove !== null}
        onClose={() => setToRemove(null)}
        title={t('remove_member_title')}
        message={toRemove ? `${toRemove.name} — ${group.name}` : ''}
        confirmLabel={t('remove_member')}
        cancelLabel={t('cancel')}
        onConfirm={() => (toRemove ? removeGroupMember(group.id, toRemove.id) : undefined)}
      />
    </Card>
  )
}

/* ---------------- Announcements ---------------- */

function Announcements({ group, canManage }: { group: GroupT; canManage: boolean }) {
  const { t, lang } = useSettings()
  const { members } = useAuth()
  const { postAnnouncement, deleteAnnouncement } = useCommunity()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [toDelete, setToDelete] = useState<number | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim() || busy) return
    setBusy(true)
    const res = await postAnnouncement(group.id, text.trim())
    setBusy(false)
    if (res.ok) setText('')
  }

  return (
    <div className="grid gap-3">
      {canManage && (
        <Card>
          <form onSubmit={submit}>
            <label htmlFor="ann-text" className="sr-only">{t('tab_announcements')}</label>
            <textarea id="ann-text" rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('announcement_ph')} className={inputCls} disabled={busy} />
            <div className="mt-2 flex justify-end">
              <GlassButton type="submit" size="sm" variant="flat" tint="tangerine" disabled={!text.trim() || busy}><Send className="size-4" />{t('post_announcement')}</GlassButton>
            </div>
          </form>
        </Card>
      )}
      {group.announcements.length === 0 && <Card><p className="text-center text-muted">{t('no_announcements')}</p></Card>}
      {group.announcements.map((a) => {
        const author = members.find((m) => m.id === a.authorId)
        return (
          <Card key={a.id}>
            <div className="mb-2 flex items-start gap-3">
              <Avatar i={author?.avatar ?? 0} size={36} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{a.authorName}</p>
                <p className="text-xs text-muted"><time dateTime={a.createdAt}>{timeAgo(a.createdAt, lang, t('just_now'))}</time></p>
              </div>
              <Megaphone className="size-4 shrink-0 text-tangerine" aria-hidden />
              {canManage && (
                <button onClick={() => setToDelete(a.id)} aria-label={t('delete')} className="grid size-8 place-items-center rounded-xl text-muted hover:bg-canvas hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-ink">
                  <Trash2 className="size-4" />
                </button>
              )}
            </div>
            <p className="whitespace-pre-line leading-relaxed">{a.text}</p>
          </Card>
        )
      })}
      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={t('delete_announcement_title')}
        message={t('cannot_undo')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        onConfirm={() => (toDelete !== null ? deleteAnnouncement(group.id, toDelete) : undefined)}
      />
    </div>
  )
}

/* ---------------- Group prayers ---------------- */

function GroupPrayers({ group }: { group: GroupT }) {
  const { t } = useSettings()
  const { prayers, addPrayer, myGroupId } = useCommunity()
  const [text, setText] = useState('')
  const [cat, setCat] = useState<Prayer['cat']>('personal')
  const [busy, setBusy] = useState(false)
  const list = prayers.filter((p) => p.groupId === group.id)
  const canPost = myGroupId === group.id

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim() || busy) return
    setBusy(true)
    const ok = await addPrayer({ text: text.trim(), cat, anon: false, scope: 'group' })
    setBusy(false)
    if (ok) setText('')
  }

  return (
    <div className="grid gap-3">
      {canPost && (
        <Card>
          <form onSubmit={submit}>
            <label htmlFor="gp-text" className="sr-only">{t('prayer_request')}</label>
            <textarea id="gp-text" rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('group_prayer_ph')} className={inputCls} disabled={busy} />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <select aria-label={t('category')} value={cat} onChange={(e) => setCat(e.target.value as Prayer['cat'])} className={`${inputCls} !w-auto !py-2 text-sm`} disabled={busy}>
                {PRAYER_CATS.map((c) => <option key={c} value={c}>{t('cat_' + c)}</option>)}
              </select>
              <GlassButton type="submit" size="sm" variant="flat" tint="tangerine" disabled={!text.trim() || busy}><Send className="size-4" />{t('post_prayer')}</GlassButton>
            </div>
            <p className="mt-2 text-xs text-muted">{t('group_prayer_privacy')}</p>
          </form>
        </Card>
      )}
      {list.length === 0 && <Card><p className="text-center text-muted">{t('no_group_prayers')}</p></Card>}
      {list.map((p) => <PrayerCard key={p.id} p={p} />)}
    </div>
  )
}

/* ---------------- Meetings & attendance ---------------- */

function Meetings({ group, canManage }: { group: GroupT; canManage: boolean }) {
  const { t, lang } = useSettings()
  const { members, meId } = useAuth()
  const { deleteMeeting } = useCommunity()
  const [form, setForm] = useState<GroupMeeting | 'new' | null>(null)
  const [toDelete, setToDelete] = useState<number | null>(null)
  const size = members.filter((m) => m.groupId === group.id).length
  const name = (id: string) => members.find((m) => m.id === id)?.name ?? '—'

  return (
    <div className="grid gap-3">
      {canManage && (
        <GlassButton variant="flat" tint="tangerine" className="justify-self-start" onClick={() => setForm('new')}>
          <CalendarCheck className="size-4" />{t('record_meeting')}
        </GlassButton>
      )}
      {group.meetings.length === 0 && <Card><p className="text-center text-muted">{t('no_meetings')}</p></Card>}
      {group.meetings.map((m) => {
        const iWasThere = meId !== null && m.attendees.includes(meId)
        return (
          <Card key={m.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{formatDayLong(m.heldOn, lang)}</p>
                {m.note && <p className="mt-0.5 text-sm text-muted">{m.note}</p>}
              </div>
              <span className="rounded-full bg-mint/20 px-2.5 py-1 text-xs font-semibold">{m.attendees.length}/{size} {t('present')}</span>
            </div>
            {canManage ? (
              <>
                <p className="mt-3 text-sm">{m.attendees.length ? m.attendees.map(name).join(', ') : <span className="text-muted">{t('nobody_present')}</span>}</p>
                <div className="mt-3 flex gap-2">
                  <GlassButton size="sm" variant="soft" tint="stone" onClick={() => setForm(m)}><Pencil className="size-3.5" />{t('edit')}</GlassButton>
                  <GlassButton size="sm" variant="soft" tint="rose" onClick={() => setToDelete(m.id)}><Trash2 className="size-3.5" />{t('delete')}</GlassButton>
                </div>
              </>
            ) : (
              <p className={`mt-3 inline-flex items-center gap-1.5 text-sm font-medium ${iWasThere ? 'text-emerald-700 dark:text-emerald-300' : 'text-muted'}`}>
                {iWasThere && <Check className="size-4" />}{iWasThere ? t('you_attended') : t('you_absent')}
              </p>
            )}
          </Card>
        )
      })}
      {canManage && <MeetingForm group={group} meeting={form === 'new' ? null : form} open={form !== null} onClose={() => setForm(null)} />}
      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={t('delete_meeting_title')}
        message={t('cannot_undo')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        onConfirm={() => (toDelete !== null ? deleteMeeting(group.id, toDelete) : undefined)}
      />
    </div>
  )
}

function MeetingForm({ group, meeting, open, onClose }: { group: GroupT; meeting: GroupMeeting | null; open: boolean; onClose: () => void }) {
  const { t } = useSettings()
  const { members } = useAuth()
  const { saveMeeting } = useCommunity()
  const roster = useMemo(() => members.filter((m) => m.groupId === group.id).sort((a, b) => a.name.localeCompare(b.name)), [members, group.id])
  const [heldOn, setHeldOn] = useState('')
  const [note, setNote] = useState('')
  const [present, setPresent] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const today = todayWIB()

  useEffect(() => {
    if (!open) return
    setHeldOn(meeting?.heldOn ?? today)
    setNote(meeting?.note ?? '')
    setPresent(new Set(meeting?.attendees ?? []))
    setError('')
    setBusy(false)
  }, [open, meeting, today])

  // Picking a date that already has a record loads it (saving replaces that record).
  const existing = !meeting ? group.meetings.find((m) => m.heldOn === heldOn) : undefined
  useEffect(() => {
    if (existing) { setNote(existing.note); setPresent(new Set(existing.attendees)) }
  }, [existing])

  const toggle = (id: string) => setPresent((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    const res = await saveMeeting(group.id, { heldOn, note: note.trim(), attendeeIds: [...present] })
    setBusy(false)
    if (res.ok) onClose()
    else setError(res.error)
  }

  return (
    <Modal open={open} onClose={() => !busy && onClose()} title={meeting || existing ? t('edit_meeting') : t('record_meeting')}>
      <FormError message={error} />
      <form onSubmit={submit}>
        <Field label={t('meeting_date')}>
          <input type="date" className={inputCls} value={heldOn} max={today} onChange={(e) => setHeldOn(e.target.value)} required disabled={busy || Boolean(meeting)} />
        </Field>
        <Field label={t('meeting_note')}>
          <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder={t('meeting_note_ph')} disabled={busy} />
        </Field>
        <fieldset className="mb-4" disabled={busy}>
          <div className="mb-1.5 flex items-center justify-between">
            <legend className="text-sm font-medium text-muted">{t('attendance_label')} · {present.size}/{roster.length}</legend>
            <button type="button" className="text-sm font-medium underline decoration-line underline-offset-4 hover:decoration-tangerine" onClick={() => setPresent(present.size === roster.length ? new Set() : new Set(roster.map((m) => m.id)))}>
              {present.size === roster.length ? t('select_none') : t('select_all')}
            </button>
          </div>
          <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-2xl border border-line">
            {roster.map((m) => (
              <li key={m.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-canvas">
                  <input type="checkbox" className="size-4 accent-tangerine" checked={present.has(m.id)} onChange={() => toggle(m.id)} />
                  <Avatar i={m.avatar} size={28} />
                  <span className="font-medium">{m.name}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <GlassButton variant="soft" tint="stone" onClick={onClose} disabled={busy}>{t('cancel')}</GlassButton>
          <GlassButton type="submit" variant="flat" tint="tangerine" disabled={busy || !heldOn}>{busy ? t('processing') : t('save')}</GlassButton>
        </div>
      </form>
    </Modal>
  )
}

/* ---------------- Group form (staff: everything; leader: details) ---------------- */

export function GroupForm({ group, open, onClose }: { group: GroupT | null; open: boolean; onClose: () => void }) {
  const { t } = useSettings()
  const router = useRouter()
  const { isStaff, members } = useAuth()
  const { saveGroup, deleteGroup } = useCommunity()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [leaderId, setLeaderId] = useState('')
  const [day, setDay] = useState('')
  const [time, setTime] = useState('')
  const [place, setPlace] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(group?.name ?? '')
    setDescription(group?.description ?? '')
    setLeaderId(group?.leaderId ?? '')
    setDay(group?.meetingDay != null ? String(group.meetingDay) : '')
    setTime(group?.meetingTime ?? '')
    setPlace(group?.meetingPlace ?? '')
    setError('')
    setBusy(false)
    setConfirmDelete(false)
  }, [open, group])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    const details = { description: description.trim(), meetingDay: day === '' ? null : Number(day), meetingTime: time || null, meetingPlace: place.trim() }
    const res = await saveGroup(isStaff ? { id: group?.id, name: name.trim(), leaderId: leaderId || null, ...details } : { id: group?.id, ...details })
    setBusy(false)
    if (res.ok) onClose()
    else setError(res.error)
  }

  const remove = async () => {
    if (!group || busy) return
    setBusy(true)
    const res = await deleteGroup(group.id)
    setBusy(false)
    if (res.ok) { onClose(); router.push('/admin') }
  }

  const leaderMovesGroup = isStaff && leaderId && members.find((m) => m.id === leaderId)?.groupId !== (group?.id ?? -1)

  return (
    <Modal open={open} onClose={() => !busy && onClose()} title={group ? t('edit_group') : t('create_group')} wide>
      <FormError message={error} />
      <form onSubmit={submit}>
        {isStaff && (
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field label={t('group_name')}>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} disabled={busy} placeholder="KK Daniel" />
            </Field>
            <Field label={t('group_leader')}>
              <select className={inputCls} value={leaderId} onChange={(e) => setLeaderId(e.target.value)} disabled={busy}>
                <option value="">{t('no_leader')}</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </Field>
          </div>
        )}
        {leaderMovesGroup && <p className="-mt-1 mb-3 text-xs text-muted">{t('leader_move_note')}</p>}
        <Field label={t('group_desc')}>
          <textarea className={inputCls} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} disabled={busy} />
        </Field>
        <div className="grid gap-x-4 sm:grid-cols-3">
          <Field label={t('meeting_day')}>
            <select className={inputCls} value={day} onChange={(e) => setDay(e.target.value)} disabled={busy}>
              <option value="">{t('day_tbd')}</option>
              {DAY_KEYS.map((k, i) => <option key={k} value={i}>{t(k)}</option>)}
            </select>
          </Field>
          <Field label={t('meeting_time')}>
            <input type="time" className={inputCls} value={time} onChange={(e) => setTime(e.target.value)} disabled={busy} />
          </Field>
          <Field label={t('meeting_place')}>
            <input className={inputCls} value={place} onChange={(e) => setPlace(e.target.value)} maxLength={160} disabled={busy} />
          </Field>
        </div>

        <div className="mt-2 flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {isStaff && group && !confirmDelete && (
              <GlassButton variant="soft" tint="rose" onClick={() => setConfirmDelete(true)} disabled={busy}><Trash2 className="size-4" />{t('delete_group')}</GlassButton>
            )}
            {isStaff && group && confirmDelete && (
              <div role="group" aria-label={t('delete_group_title')} className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">{t('delete_group_title')}</span>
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
        {isStaff && group && confirmDelete && <p className="mt-2 text-xs text-muted">{t('delete_group_desc')}</p>}
      </form>
    </Modal>
  )
}
