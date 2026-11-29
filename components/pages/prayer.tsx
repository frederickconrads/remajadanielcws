'use client'
import { useState } from 'react'
import { CheckCircle2, Flag, Globe, HandHeart, MessageCircle, PenLine, Plus, ShieldAlert, Trash2, UsersRound } from 'lucide-react'
import { PRAYER_CATS, type Prayer } from '@/lib/data'
import { timeAgo } from '@/lib/format'
import { useAuth, useCommunity, useSettings } from '@/lib/store'
import { Avatar, Card, ConfirmDialog, Field, GlassButton, Modal, PageTitle, Pills, RoleBadge, inputCls } from '../ui-kit'

export function PrayerCard({ p }: { p: Prayer }) {
  const { t, lang } = useSettings()
  const { meId, members, roleOf, isStaff, name, avatar } = useAuth()
  const { togglePray, addPrayerComment, addPrayerUpdate, reportPrayer, deletePrayer, groups } = useCommunity()
  const groupName = p.groupId !== null ? groups.find((g) => g.id === p.groupId)?.name ?? t('nav_group') : null
  const [open, setOpen] = useState(false)
  const [comment, setComment] = useState('')
  const [upd, setUpd] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<'delete' | 'report' | null>(null)
  const m = members.find((x) => x.id === p.authorId)
  const mine = Boolean(meId && p.authorId === meId)
  const authorName = p.anon ? t('anon_name') : mine ? name : m?.name ?? t('anon_name')

  const pray = () => { void togglePray(p.id) }
  const addComment = async () => {
    if (!comment.trim()) return
    if (await addPrayerComment(p.id, comment.trim())) setComment('')
  }
  return (
    <Card className="rise">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar i={mine ? avatar : m?.avatar ?? 0} anon={p.anon} />
          <div>
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              {authorName}
              {p.anon ? <span className="rounded-full bg-stone-500/15 px-2.5 py-0.5 text-xs font-semibold">{t('anon_name')}</span> : <RoleBadge role={roleOf(p.authorId)} />}
            </p>
            <p className="text-xs text-muted"><time dateTime={p.createdAt} title={new Date(p.createdAt).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}>{timeAgo(p.createdAt, lang, t('just_now'))}</time> · {t('cat_' + p.cat)}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {p.answered && <span className="flex items-center gap-1 rounded-full bg-mint/20 px-2.5 py-1 text-xs font-semibold"><CheckCircle2 className="size-3.5 text-mint" />{t('answered')}</span>}
          {groupName && (
            <span className="flex items-center gap-1 rounded-full bg-cobalt/15 px-2.5 py-1 text-xs font-semibold" title={t('group_prayer_privacy')}>
              <UsersRound className="size-3.5 text-cobalt" />{groupName}
            </span>
          )}
        </div>
      </div>
      <p className="mt-3 leading-relaxed text-pretty">{p.text}</p>

      {p.updates.length > 0 && (
        <ul className="mt-3 space-y-2 rounded-2xl bg-canvas p-3">
          {p.updates.map((u, i) => (
            <li key={i} className="text-sm"><span className="font-semibold text-tangerine">{t('update')} · {u.at}</span><br />{u.text}</li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <GlassButton size="sm" tint="tangerine" variant={p.prayed ? 'solid' : 'soft'} onClick={pray} aria-pressed={p.prayed}>
          <HandHeart className="size-4" />{t('i_pray')} · {p.prays}
        </GlassButton>
        <GlassButton size="sm" tint="cobalt" variant="soft" onClick={() => setOpen(!open)} aria-expanded={open}>
          <MessageCircle className="size-4" />{t('comments')} · {p.comments.length}
        </GlassButton>
        {mine && !p.answered && <GlassButton size="sm" tint="mint" variant="soft" onClick={() => setUpd('')}><Plus className="size-4" />{t('add_update')}</GlassButton>}
        {mine && !p.answered && (
          <GlassButton size="sm" tint="mint" onClick={() => void addPrayerUpdate(p.id, t('answered_text'), true)}>
            <CheckCircle2 className="size-4" />{t('mark_answered')}
          </GlassButton>
        )}
        {!mine && meId && (
          <GlassButton size="sm" tint="stone" variant="soft" onClick={() => setConfirm('report')}>
            <Flag className="size-3.5" />{t('report')}
          </GlassButton>
        )}
        {(isStaff || mine) && (
          <GlassButton size="sm" tint="rose" variant="soft" className="ml-auto" onClick={() => setConfirm('delete')}>
            {mine ? <Trash2 className="size-4" /> : <ShieldAlert className="size-4" />}{mine ? t('delete') : t('moderate')}
          </GlassButton>
        )}
      </div>

      {open && (
        <div className="mt-4 space-y-3 border-t border-line pt-4">
          {p.comments.length === 0 && <p className="text-sm text-muted">{t('no_comments')}</p>}
          {p.comments.map((c, i) => (
            <p key={i} className="text-sm"><b>{c.author}</b> <span className="text-muted">{c.text}</span></p>
          ))}
          <div className="flex gap-2">
            <input maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void addComment()} placeholder={t('write_comment')} aria-label={t('write_comment')} className={inputCls} />
            <GlassButton tint="cobalt" onClick={() => void addComment()}>{t('send')}</GlassButton>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === 'report' ? t('report_confirm_title') : t('delete_confirm_title')}
        message={confirm === 'report' ? t('report_confirm_desc') : t('delete_confirm_desc')}
        confirmLabel={confirm === 'report' ? t('report') : t('delete')}
        cancelLabel={t('cancel')}
        tint={confirm === 'report' ? 'tangerine' : 'rose'}
        onConfirm={() => (confirm === 'report' ? reportPrayer(p.id) : deletePrayer(p.id))}
      />

      <Modal open={upd !== null} onClose={() => setUpd(null)} title={t('add_update')}>
        <Field label={t('update')}><textarea rows={4} value={upd ?? ''} onChange={(e) => setUpd(e.target.value)} className={inputCls} /></Field>
        <GlassButton tint="mint" className="w-full" onClick={async () => { if (upd?.trim() && await addPrayerUpdate(p.id, upd.trim(), false)) setUpd(null) }}>{t('save')}</GlassButton>
      </Modal>
    </Card>
  )
}

export function PrayerPage() {
  const { t } = useSettings()
  const { requireLogin } = useAuth()
  const { prayers, addPrayer, groups, myGroupId } = useCommunity()
  const myGroup = groups.find((g) => g.id === myGroupId) ?? null
  const [cat, setCat] = useState<string>('all')
  const [form, setForm] = useState(false)
  const [text, setText] = useState('')
  const [fcat, setFcat] = useState<Prayer['cat']>('personal')
  const [anon, setAnon] = useState(false)
  const [scope, setScope] = useState<'all' | 'group'>('all')
  const list = prayers.filter((p) => cat === 'all' || p.cat === cat)
  const submit = async () => {
    if (!text.trim()) return
    if (await addPrayer({ text: text.trim(), cat: fcat, anon, scope: myGroup ? scope : 'all' })) {
      setText(''); setAnon(false); setScope('all'); setForm(false)
    }
  }
  return (
    <div className="rise">
      <PageTitle title={t('nav_prayer')} sub={t('prayer_sub')} action={
        <GlassButton size="lg" tint="tangerine" onClick={() => requireLogin() && setForm(true)}><PenLine className="size-5" />{t('write_prayer')}</GlassButton>
      } />
      <div className="mb-5">
        <Pills value={cat} onChange={setCat} items={[{ k: 'all', label: t('cat_all') }, ...PRAYER_CATS.map((c) => ({ k: c as string, label: t('cat_' + c) }))]} />
      </div>
      <div className="mx-auto grid gap-4 md:max-w-none md:grid-cols-2 md:items-start">
        {list.map((p) => <PrayerCard key={p.id} p={p} />)}
        {list.length === 0 && <Card className="md:col-span-2"><p className="text-center text-muted">{t('empty_prayers')}</p></Card>}
      </div>
      <Modal open={form} onClose={() => setForm(false)} title={t('write_prayer')}>
        <Field label={t('prayer_request')}><textarea rows={5} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} className={inputCls} placeholder={t('prayer_ph')} /></Field>
        <Field label={t('category')}>
          <select value={fcat} onChange={(e) => setFcat(e.target.value as Prayer['cat'])} className={inputCls}>
            {PRAYER_CATS.map((c) => <option key={c} value={c}>{t('cat_' + c)}</option>)}
          </select>
        </Field>
        {myGroup && (
          <fieldset className="mb-4">
            <legend className="mb-1.5 text-sm font-medium text-muted">{t('share_to')}</legend>
            <div className="grid grid-cols-2 gap-2" role="radiogroup">
              {([['all', Globe, t('scope_all')], ['group', UsersRound, myGroup.name]] as const).map(([k, Icon, label]) => (
                <button
                  key={k} type="button" role="radio" aria-checked={scope === k} onClick={() => setScope(k)}
                  className={`flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-colors ${scope === k ? 'border-tangerine bg-tangerine/10' : 'border-line bg-canvas hover:border-ink/30'}`}
                >
                  <Icon className={`size-4 shrink-0 ${scope === k ? 'text-tangerine' : 'text-muted'}`} /><span className="truncate">{label}</span>
                </button>
              ))}
            </div>
            {scope === 'group' && <p className="mt-2 text-xs text-muted">{t('group_prayer_privacy')}</p>}
          </fieldset>
        )}
        <button type="button" role="switch" aria-checked={anon} onClick={() => setAnon(!anon)} className="mb-4 flex w-full items-center justify-between rounded-2xl border border-line bg-canvas px-4 py-3 text-left">
          <span><span className="block font-semibold">{t('anon_toggle')}</span><span className="text-sm text-muted">{t('anon_desc')}</span></span>
          <span className={`flex h-7 w-12 items-center rounded-full p-1 transition ${anon ? 'bg-mint' : 'bg-stone-400/50'}`}>
            <span className={`size-5 rounded-full bg-white transition-transform ${anon ? 'translate-x-5' : ''}`} />
          </span>
        </button>
        <GlassButton size="lg" tint="tangerine" className="w-full" disabled={!text.trim()} onClick={submit}>{t('post_prayer')}</GlassButton>
      </Modal>
    </div>
  )
}
