'use client'
import { useEffect, useState } from 'react'
import { Award, BookOpen, Check, Compass, Flame, Heart, KeyRound, LogOut, Mail as MailIcon, Send, ShieldCheck, Sparkles, Wheat } from 'lucide-react'
import { DISCIPLES } from '@/lib/data'
import { useAuth, useCommunity, useSay, useSettings } from '@/lib/store'
import { Avatar, Card, Field, GlassButton, GlassNavLink, Modal, PageTitle, PasswordInput, Pills, RoleBadge, inputCls } from '../ui-kit'

export function ProfilePage() {
  const { t, lang } = useSettings()
  const { meId, role, name, bio, avatar, updateProfile, logout, members } = useAuth()
  const { mails, openMail, thankMail, sendMail, sent, earned, prayers, bookmarks, VERSES, toggleBookmark } = useCommunity()
  const say = useSay()
  const [tab, setTab] = useState<'mail' | 'saved'>('mail')
  const [pick, setPick] = useState(false)
  const [send, setSend] = useState(false)
  const [to, setTo] = useState('m4')
  const [note, setNote] = useState('')
  const [draftName, setDraftName] = useState(name)
  const [draftBio, setDraftBio] = useState(bio)

  useEffect(() => {
    setDraftName(name)
    setDraftBio(bio)
  }, [name, bio])

  const badges = [
    { k: 'founding', Icon: Award, on: earned.founding },
    { k: 'streak', Icon: Flame, on: earned.streak },
    { k: 'prayer', Icon: Heart, on: earned.prayer },
    { k: 'bread', Icon: Wheat, on: earned.bread },
    { k: 'explorer', Icon: Compass, on: earned.explorer },
  ]
  const unread = mails.filter((m) => !m.opened).length
  const savedVerses = bookmarks.filter((i) => VERSES[i] !== undefined)
  const mine = prayers.filter((p) => p.authorId === meId)
  const recipients = members.filter((m) => m.id !== meId)
  const effectiveTo = recipients.some((m) => m.id === to) ? to : recipients[0]?.id ?? ''

  return (
    <div className="rise">
      <PageTitle title={t('nav_profile')} action={
        <GlassButton size="sm" variant="soft" tint="stone" onClick={() => void logout()}><LogOut className="size-4" />{t('logout')}</GlassButton>
      } />
      <div className="grid gap-5 md:grid-cols-12">
        <div className="grid content-start gap-5 md:col-span-5">
        <Card>
          <div className="flex items-center gap-4">
            <button onClick={() => setPick(true)} aria-label={t('choose_avatar')} className="rounded-3xl transition hover:scale-105"><Avatar i={avatar} size={88} /></button>
            <div className="min-w-0">
              <input aria-label={t('display_name')} value={draftName} onChange={(e) => setDraftName(e.target.value)} maxLength={60} onBlur={() => { const n = draftName.trim(); if (!n) setDraftName(name); else if (n !== name) void updateProfile({ name: n }) }} className="w-full rounded-xl bg-transparent px-1 font-heading text-2xl font-extrabold outline-none focus:bg-canvas" />
              <div className="mt-1"><RoleBadge role={role} /></div>
              <button onClick={() => setPick(true)} className="mt-1 text-sm font-medium text-tangerine underline underline-offset-2">{t('choose_avatar')}</button>
            </div>
          </div>
          <Field label={t('bio')}><textarea rows={3} maxLength={300} value={draftBio} onChange={(e) => setDraftBio(e.target.value)} onBlur={() => { if (draftBio !== bio) void updateProfile({ bio: draftBio }) }} className={`${inputCls} mt-3`} /></Field>
          <h2 className="mb-3 mt-2 text-lg">{t('achievements')}</h2>
          <div className="grid grid-cols-3 gap-2">
            {badges.map(({ k, Icon, on }) => (
              <div key={k} className={`rounded-2xl border border-line p-3 text-center ${on ? 'bg-amber/15' : 'opacity-50'}`} title={t('ach_' + k + '_d')}>
                <Icon className={`mx-auto size-6 ${on ? 'text-tangerine' : 'text-muted'}`} />
                <p className="mt-1 text-xs font-semibold leading-tight">{t('ach_' + k)}</p>
                <p className="text-[10px] text-muted">{on ? t('earned') : t('locked')}</p>
              </div>
            ))}
          </div>
        </Card>
        <SecurityCard />
        </div>

        <div className="md:col-span-7">
          <Pills value={tab} onChange={setTab} tint="cobalt" items={[{ k: 'mail', label: `${t('mailbox')}${unread ? ` (${unread})` : ''}` }, { k: 'saved', label: t('saved') }]} />
          {tab === 'mail' ? (
            <div className="mt-4 grid gap-3">
              <GlassButton tint="cobalt" size="lg" className="justify-self-start" onClick={() => setSend(true)}><Send className="size-4" />{t('send_private')}</GlassButton>
              {mails.length === 0 && <Card><p className="text-center text-muted">{t('empty_mail')}</p></Card>}
              {mails.map((m) => (
                <Card key={m.id} className="rise">
                  {!m.opened ? (
                    <button className="flex w-full items-center gap-3 text-left" onClick={() => void openMail(m.id)}>
                      <span className="grid size-11 place-items-center rounded-2xl bg-tangerine/15"><MailIcon className="size-5 text-tangerine" /></span>
                      <span><b>{t('from')} {m.from}</b><br /><span className="text-sm text-muted">{t('tap_open')}</span></span>
                    </button>
                  ) : (
                    <div className="pop">
                      <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-muted"><Sparkles className="size-4 text-amber" />{t('from')} {m.from}</p>
                      <p className="leading-relaxed">{m.text}</p>
                      <GlassButton size="sm" tint="mint" variant={m.thanked ? 'solid' : 'soft'} className="mt-3" disabled={m.thanked} onClick={() => void thankMail(m.id)}>
                        {m.thanked ? <Check className="size-4" /> : <Heart className="size-4" />}{t('thanks_pray')}
                      </GlassButton>
                    </div>
                  )}
                </Card>
              ))}
              {sent.length > 0 && <h3 className="mt-2 text-sm text-muted">{t('sent_notes')}</h3>}
              {sent.map((s, i) => <Card key={i}><p className="text-sm text-muted">{t('to')} {s.to}</p><p>{s.text}</p></Card>)}
            </div>
          ) : (
            <div className="mt-4 grid gap-4">
              <Card>
                <h3 className="mb-3 text-lg">{t('my_prayers')}</h3>
                {mine.length === 0 && <p className="text-muted">{t('empty_mine')}</p>}
                <ul className="space-y-3">
                  {mine.map((p) => <li key={p.id} className="rounded-2xl bg-canvas p-3 text-sm">{p.text}<span className="mt-1 block text-xs text-muted">{p.answered ? t('answered') : `${p.prays} ${t('praying')}`}</span></li>)}
                </ul>
                <GlassNavLink href="/prayer" size="sm" tint="tangerine" variant="soft" className="mt-3">{t('nav_prayer')}</GlassNavLink>
              </Card>
              <Card>
                <h3 className="mb-3 flex items-center gap-2 text-lg"><BookOpen className="size-5" />{t('saved_verses')}</h3>
                {savedVerses.length === 0 && <p className="text-muted">{t('empty_verses')}</p>}
                <ul className="space-y-3">
                  {savedVerses.map((i) => (
                    <li key={i} className="rounded-2xl bg-canvas p-3 text-sm">
                      <p>&ldquo;{lang === 'id' ? VERSES[i].id : VERSES[i].en}&rdquo;</p>
                      <div className="mt-2 flex items-center justify-between"><b>{VERSES[i].ref}</b>
                        <button className="text-xs font-semibold text-tangerine" onClick={() => void toggleBookmark(i)}>{t('remove')}</button></div>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          )}
        </div>
      </div>

      <Modal open={pick} onClose={() => setPick(false)} title={t('choose_avatar')}>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {DISCIPLES.map((d, i) => (
            <button key={d} onClick={() => { void updateProfile({ avatar: i }); setPick(false); say(d) }} aria-pressed={avatar === i} className={`flex flex-col items-center gap-1.5 rounded-2xl p-2 text-xs font-semibold transition hover:bg-canvas ${avatar === i ? 'bg-canvas ring-2 ring-tangerine' : ''}`}>
              <Avatar i={i} size={56} />{d}
            </button>
          ))}
        </div>
      </Modal>
      <Modal open={send} onClose={() => setSend(false)} title={t('send_private')}>
        <Field label={t('to')}>
          <select value={effectiveTo} onChange={(e) => setTo(e.target.value)} className={inputCls}>
            {recipients.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </Field>
        <Field label={t('message')}><textarea rows={4} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} /></Field>
        <GlassButton size="lg" tint="cobalt" className="w-full" disabled={!note.trim() || !effectiveTo} onClick={async () => { if (await sendMail(effectiveTo, note.trim())) { setNote(''); setSend(false) } }}>
          <Send className="size-4" />{t('send')}
        </GlassButton>
      </Modal>
    </div>
  )
}

/** Account security: change password (signs out other devices). */
function SecurityCard() {
  const { t } = useSettings()
  const { changePassword } = useAuth()
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const close = () => { if (busy) return; setOpen(false); setCurrent(''); setNext(''); setConfirm(''); setError('') }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (next !== confirm) { setError(t('password_mismatch')); return }
    setBusy(true)
    setError('')
    const res = await changePassword(current, next)
    setBusy(false)
    if (res.ok) { setOpen(false); setCurrent(''); setNext(''); setConfirm('') }
    else setError(res.error)
  }

  return (
    <Card>
      <h2 className="flex items-center gap-2 text-lg"><ShieldCheck className="size-5 text-mint" />{t('security')}</h2>
      <p className="mb-4 mt-1 text-sm text-muted">{t('security_desc')}</p>
      <GlassButton size="sm" variant="soft" tint="stone" onClick={() => setOpen(true)}><KeyRound className="size-4" />{t('change_password')}</GlassButton>
      <Modal open={open} onClose={close} title={t('change_password')}>
        {error && <p role="alert" className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300">{error}</p>}
        <form onSubmit={submit}>
          <Field label={t('current_password')}>
            <PasswordInput id="pw-current" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required maxLength={200} disabled={busy} />
          </Field>
          <Field label={t('new_password')}>
            <PasswordInput id="pw-new" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" required minLength={6} maxLength={200} hint={t('password_hint')} disabled={busy} />
          </Field>
          <Field label={t('confirm_password')}>
            <PasswordInput id="pw-confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required minLength={6} maxLength={200} disabled={busy} aria-invalid={confirm && confirm !== next ? true : undefined} />
          </Field>
          <p className="mb-4 text-xs text-muted">{t('other_devices_signed_out')}</p>
          <GlassButton type="submit" variant="flat" tint="tangerine" className="w-full" disabled={busy}>{busy ? t('processing') : t('save_password')}</GlassButton>
        </form>
      </Modal>
    </Card>
  )
}
