'use client'
import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, ExternalLink, FileText, Link2, Play, Plus } from 'lucide-react'
import type { PPT, Vid } from '@/lib/data'
import { useAuth, useCommunity, useSay, useSettings } from '@/lib/store'
import { Field, GlassButton, GlassLink, Modal, PageTitle, Pills, inputCls } from '../ui-kit'

const ytId = (s: string) => s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1] ?? (/^[\w-]{11}$/.test(s.trim()) ? s.trim() : null)

function Player({ list, title }: { list: Vid[]; title: string }) {
  const { t } = useSettings()
  const [cur, setCur] = useState(0)
  const v = list[Math.min(cur, list.length - 1)]
  if (!v) return <p className="text-muted">{t('no_results')}</p>
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <div className="aspect-video overflow-hidden rounded-3xl bg-black">
          <iframe key={v.yt + cur} title={v.title} className="size-full" src={`https://www.youtube-nocookie.com/embed/${v.yt}`} allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen />
        </div>
        <h2 className="mt-3 text-xl">{v.title}</h2>
        <p className="text-sm text-muted">{v.by}</p>
      </div>
      <div className="grid content-start gap-2">
        <h3 className="text-sm text-muted">{title}</h3>
        {list.map((e, i) => (
          <button key={e.id} onClick={() => setCur(i)} aria-current={i === cur} className={`flex items-center gap-3 rounded-2xl border p-3 text-left text-sm font-medium transition hover:border-tangerine ${i === cur ? 'border-tangerine bg-tangerine/10' : 'border-line bg-surface'}`}>
            <Play className="size-4 shrink-0 text-tangerine" />{e.title}
          </button>
        ))}
      </div>
    </div>
  )
}

function SlideModal({ ppt, onClose }: { ppt: PPT | null; onClose: () => void }) {
  const { t } = useSettings()
  const [i, setI] = useState(0)
  useEffect(() => {
    setI(0)
  }, [ppt?.id])
  if (!ppt) return null
  const n = ppt.slides.length
  const driveUrl = ppt.slides.find((x) => /^https?:\/\//i.test(x.trim()))
  return (
    <Modal open onClose={() => { setI(0); onClose() }} title={ppt.title} wide>
      <div className="overflow-hidden rounded-2xl border border-line">
        <div className="flex items-center gap-2 bg-canvas px-4 py-2 text-xs text-muted"><FileText className="size-4 text-cobalt" />Google Drive · {ppt.title}.pptx<span className="ml-auto">{i + 1} / {n}</span></div>
        <div key={i} className="rise grid aspect-video place-items-center bg-cobalt p-8 text-center text-white">
          {/^https?:\/\//i.test(ppt.slides[i].trim())
            ? <p className="font-heading text-xl font-extrabold">{t('drive_link')}</p>
            : <p className="font-heading text-2xl font-extrabold text-balance sm:text-4xl">{ppt.slides[i]}</p>}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <GlassButton size="sm" variant="soft" tint="cobalt" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft className="size-4" />{t('prev')}</GlassButton>
        <div className="flex gap-1.5">{ppt.slides.map((_, k) => <button key={k} aria-label={`Slide ${k + 1}`} onClick={() => setI(k)} className={`size-2.5 rounded-full ${k === i ? 'bg-cobalt' : 'bg-line'}`} />)}</div>
        <GlassButton size="sm" tint="cobalt" disabled={i === n - 1} onClick={() => setI(i + 1)}>{t('next')}<ChevronRight className="size-4" /></GlassButton>
      </div>
      {driveUrl && (
        <GlassLink href={driveUrl} target="_blank" rel="noopener noreferrer" size="sm" tint="mint" variant="soft" className="mt-4 w-full">
          <ExternalLink className="size-4" />{t('open_drive')}
        </GlassLink>
      )}
    </Modal>
  )
}

export function MediaPage() {
  const { t } = useSettings()
  const { canEditMedia } = useAuth()
  const { ppts, podcasts, testimonies, addMedia } = useCommunity()
  const say = useSay()
  const [tab, setTab] = useState<'ppt' | 'pod' | 'vid'>('ppt')
  const [open, setOpen] = useState<PPT | null>(null)
  const [add, setAdd] = useState(false)
  const [kind, setKind] = useState<'ppt' | 'pod' | 'vid'>('ppt')
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const submit = async () => {
    if (!title.trim()) return
    if (kind !== 'ppt' && !ytId(url)) { say(t('bad_link')); return }
    if (await addMedia({ kind, title: title.trim(), url: url.trim() })) {
      setTitle(''); setUrl(''); setAdd(false); setTab(kind)
    }
  }
  return (
    <div className="rise">
      <PageTitle title={t('nav_media')} sub={t('media_sub')} action={canEditMedia && <GlassButton size="lg" tint="cobalt" onClick={() => { setKind(tab); setAdd(true) }}><Plus className="size-5" />{t('add_media')}</GlassButton>} />
      <div className="mb-5"><Pills value={tab} onChange={setTab} tint="cobalt" items={[{ k: 'ppt', label: t('tab_ppt') }, { k: 'pod', label: t('tab_pod') }, { k: 'vid', label: t('tab_vid') }]} /></div>
      {tab === 'ppt' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ppts.length === 0 && <p className="text-muted">{t('no_results')}</p>}
          {ppts.map((p) => (
            <button key={p.id} onClick={() => setOpen(p)} className="overflow-hidden rounded-3xl border border-line bg-surface text-left transition hover:-translate-y-0.5 hover:border-cobalt">
              <div className="grid aspect-video place-items-center bg-cobalt p-4 text-center font-heading text-lg font-extrabold text-white text-balance">{p.slides[0]}</div>
              <div className="p-4"><h3 className="text-lg">{p.title}</h3><p className="text-sm text-muted">{p.speaker} · {p.date} · {p.slides.length} slide</p></div>
            </button>
          ))}
        </div>
      )}
      {tab === 'pod' && <Player list={podcasts} title={t('episodes')} />}
      {tab === 'vid' && <Player list={testimonies} title={t('videos')} />}
      <SlideModal ppt={open} onClose={() => setOpen(null)} />
      <Modal open={add} onClose={() => setAdd(false)} title={t('add_media')}>
        <Field label={t('type')}>
          <select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="ppt">{t('tab_ppt')}</option><option value="pod">{t('tab_pod')}</option><option value="vid">{t('tab_vid')}</option>
          </select>
        </Field>
        <Field label={t('title')}><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label={kind === 'ppt' ? t('drive_link') : t('yt_link')}>
          <div className="relative"><Link2 className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" /><input className={`${inputCls} !pl-11`} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" /></div>
        </Field>
        <GlassButton size="lg" tint="cobalt" className="w-full" onClick={submit}>{t('save')}</GlassButton>
      </Modal>
    </div>
  )
}
