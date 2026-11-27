'use client'
import { Fragment, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ChevronsDown, Minus, Pause, Pencil, Plus, Search } from 'lucide-react'
import type { Song } from '@/lib/data'
import { useAuth, useCommunity, useSettings } from '@/lib/store'
import { Card, Field, GlassButton, Modal, PageTitle, Pills, inputCls } from '../ui-kit'

const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT_SCALE = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
const FLAT: Record<string, string> = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' }
const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm'])
const CHORD_TOKEN_RE = /^([A-G][#b]?)(.*)$/
const CHORD_PART_RE = /^[A-G][#b]?(?:m|maj|min|dim|aug|sus|add|[0-9])*$/

function trNote(note: string, n: number, preferFlat: boolean) {
  const i = SHARP.indexOf(FLAT[note] ?? note)
  if (i < 0) return note
  const scale = preferFlat ? FLAT_SCALE : SHARP
  return scale[(i + n + 120) % 12]
}

function tr(chord: string, n: number, preferFlat = false) {
  const parts = chord.split('/')
  if (!parts.every((p) => CHORD_PART_RE.test(p.trim()))) return chord
  return parts
    .map((p) => {
      const m = p.trim().match(CHORD_TOKEN_RE)
      return m ? `${trNote(m[1], n, preferFlat)}${m[2]}` : p
    })
    .join('/')
}

function Lyrics({ text, shift, preferFlat }: { text: string; shift: number; preferFlat: boolean }) {
  return (
    <div className="space-y-3 text-lg">
      {text.split('\n').map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-4" />
        const segs = line.split(/(\[[^\]]+\])/).filter(Boolean)
        const out: { c: string; l: string }[] = []
        let c = ''
        segs.forEach((s) => {
          if (s.startsWith('[')) { if (c) out.push({ c, l: '' }); c = s.slice(1, -1) }
          else { out.push({ c, l: s }); c = '' }
        })
        if (c) out.push({ c, l: '' })
        return (
          <p key={i} className="flex flex-wrap items-end leading-tight">
            {out.map((o, j) => (
              <Fragment key={j}>
                <span className="inline-flex flex-col">
                  <span className="h-6 pr-2 font-bold text-tangerine">{o.c ? tr(o.c, shift, preferFlat) : ''}</span>
                  <span className="whitespace-pre">{o.l || '\u00a0'}</span>
                </span>
              </Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}

function Detail({ song, onBack, onEdit, canEdit }: { song: Song; onBack: () => void; onEdit: () => void; canEdit: boolean }) {
  const { t } = useSettings()
  const [shift, setShift] = useState(0)
  const [auto, setAuto] = useState(false)
  const [speed, setSpeed] = useState<1 | 2 | 3>(1)
  const box = useRef<HTMLDivElement>(null)
  const currentKey = tr(song.key, shift, FLAT_KEYS.has(song.key) || song.key.includes('b'))
  const preferFlat = FLAT_KEYS.has(currentKey) || currentKey.includes('b')

  useEffect(() => {
    setShift(0)
    setAuto(false)
  }, [song.id])

  useEffect(() => {
    if (!auto) return
    const delay = speed === 1 ? 45 : speed === 2 ? 25 : 14
    const i = setInterval(() => {
      const el = box.current
      if (!el) return
      el.scrollTop += 1
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) setAuto(false)
    }, delay)
    return () => clearInterval(i)
  }, [auto, speed])
  return (
    <div className="rise">
      <GlassButton size="sm" variant="soft" tint="stone" onClick={onBack} className="mb-4"><ArrowLeft className="size-4" />{t('back')}</GlassButton>
      <PageTitle title={song.title} sub={`${song.artist} · ${t(song.type)} · ${t('key')} ${currentKey}`} action={canEdit && <GlassButton size="sm" tint="cobalt" variant="soft" onClick={onEdit}><Pencil className="size-4" />{t('edit_song')}</GlassButton>} />
      <div className="sticky top-16 z-10 mb-4 flex flex-wrap items-center gap-2 md:top-28">
        <GlassButton size="sm" tint="cobalt" aria-label="-1" onClick={() => setShift((s) => s - 1)}><Minus className="size-4" />1</GlassButton>
        <span className="min-w-14 rounded-full bg-surface px-3 py-1.5 text-center text-sm font-bold">{shift > 0 ? `+${shift}` : shift}</span>
        <GlassButton size="sm" tint="cobalt" aria-label="+1" onClick={() => setShift((s) => s + 1)}><Plus className="size-4" />1</GlassButton>
        <GlassButton size="sm" tint="tangerine" variant={auto ? 'solid' : 'soft'} onClick={() => setAuto(!auto)} aria-pressed={auto}>
          {auto ? <Pause className="size-4" /> : <ChevronsDown className="size-4" />}{t('autoscroll')}
        </GlassButton>
        <GlassButton size="sm" tint="amber" variant="soft" onClick={() => setSpeed((s) => (s === 3 ? 1 : ((s + 1) as 1 | 2 | 3)))} aria-label={t('speed')}>
          {speed}x
        </GlassButton>
        {shift !== 0 && <GlassButton size="sm" tint="stone" variant="soft" onClick={() => setShift(0)}>{t('reset')}</GlassButton>}
      </div>
      <Card>
        <div ref={box} className="max-h-[60dvh] overflow-y-auto pr-2"><Lyrics text={song.lyrics} shift={shift} preferFlat={preferFlat} /><div className="h-24" /></div>
      </Card>
    </div>
  )
}

export function WorshipPage({ songId = null }: { songId?: number | null }) {
  const router = useRouter()
  const { t } = useSettings()
  const { canEditMedia } = useAuth()
  const { songs, saveSong } = useCommunity()
  const [q, setQ] = useState('')
  const [type, setType] = useState<'all' | 'praise' | 'worship'>('all')
  const [edit, setEdit] = useState<Partial<Song> | null>(null)
  const sel = songId !== null ? songs.find((s) => s.id === songId) : undefined
  const list = songs.filter((s) => (type === 'all' || s.type === type) && `${s.title} ${s.artist}`.toLowerCase().includes(q.toLowerCase()))
  const save = async () => {
    if (!edit?.title?.trim() || !edit.lyrics?.trim()) return
    if (await saveSong(edit)) setEdit(null)
  }
  return (
    <>
      {sel ? (
        <Detail song={sel} canEdit={canEditMedia} onBack={() => router.push('/worship')} onEdit={() => setEdit(sel)} />
      ) : (
        <div className="rise">
          <PageTitle title={t('nav_worship')} sub={t('worship_sub')} action={canEditMedia && <GlassButton size="lg" tint="cobalt" onClick={() => setEdit({ type: 'worship' })}><Plus className="size-5" />{t('add_song')}</GlassButton>} />
          <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative md:w-80">
              <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search_song')} aria-label={t('search_song')} className={`${inputCls} !pl-11`} />
            </div>
            <Pills value={type} onChange={setType} tint="cobalt" items={[{ k: 'all', label: t('cat_all') }, { k: 'praise', label: t('praise') }, { k: 'worship', label: t('worship') }]} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((s) => (
              <Link key={s.id} href={`/worship/${s.id}`} className="rounded-3xl border border-line bg-surface p-5 text-left transition hover:-translate-y-0.5 hover:border-cobalt">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.type === 'praise' ? 'bg-tangerine/20' : 'bg-cobalt/20'}`}>{t(s.type)}</span>
                <h3 className="mt-3 text-xl">{s.title}</h3>
                <p className="text-sm text-muted">{s.artist} · {t('key')} {s.key}</p>
              </Link>
            ))}
            {list.length === 0 && <p className="text-muted">{t('no_results')}</p>}
          </div>
        </div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? t('edit_song') : t('add_song')} wide>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field label={t('title')}><input className={inputCls} value={edit?.title ?? ''} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
          <Field label={t('artist')}><input className={inputCls} value={edit?.artist ?? ''} onChange={(e) => setEdit({ ...edit, artist: e.target.value })} /></Field>
          <Field label={t('type')}>
            <select className={inputCls} value={edit?.type ?? 'worship'} onChange={(e) => setEdit({ ...edit, type: e.target.value as Song['type'] })}>
              <option value="praise">{t('praise')}</option><option value="worship">{t('worship')}</option>
            </select>
          </Field>
          <Field label={t('key')}><input className={inputCls} value={edit?.key ?? ''} onChange={(e) => setEdit({ ...edit, key: e.target.value })} placeholder="G" /></Field>
        </div>
        <Field label={t('lyrics_chords')}><textarea rows={8} className={`${inputCls} font-mono text-sm`} value={edit?.lyrics ?? ''} onChange={(e) => setEdit({ ...edit, lyrics: e.target.value })} placeholder="[G]Kau setia di [D]sepanjang hari" /></Field>
        <GlassButton size="lg" tint="cobalt" className="w-full" onClick={save}>{t('save')}</GlassButton>
      </Modal>
    </>
  )
}
