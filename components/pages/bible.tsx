'use client'
import { useState } from 'react'
import { Bookmark, BookOpen, Check, Dices } from 'lucide-react'
import { useCommunity, useSettings } from '@/lib/store'
import { Card, GlassButton, PageTitle } from '../ui-kit'

export function BiblePage() {
  const { t, lang } = useSettings()
  const { VERSES, DEVOTIONALS, bookmarks, toggleBookmark, setVersesSeen, devosRead, setDevosRead } = useCommunity()
  const [vi, setVi] = useState(0)
  const [open, setOpen] = useState<number | null>(null)
  const v = VERSES[vi]
  const random = () => {
    let n = vi
    while (n === vi) n = Math.floor(Math.random() * VERSES.length)
    setVi(n); setVersesSeen((c) => c + 1)
  }
  return (
    <div className="rise">
      <PageTitle title={t('nav_bible')} sub={t('bible_sub')} />
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5 lg:self-start">
          <h2 className="mb-3 text-sm font-semibold text-muted">{t('verse_explorer')}</h2>
          <blockquote key={vi} className="rise text-xl leading-relaxed text-pretty">&ldquo;{lang === 'id' ? v.id : v.en}&rdquo;</blockquote>
          <p className="mt-2 font-heading text-lg font-bold">{v.ref}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <GlassButton tint="tangerine" onClick={random}><Dices className="size-4" />{t('random_verse')}</GlassButton>
            <GlassButton tint="amber" variant={bookmarks.includes(vi) ? 'solid' : 'soft'} onClick={() => toggleBookmark(vi)}>
              <Bookmark className={`size-4 ${bookmarks.includes(vi) ? 'fill-current' : ''}`} />{bookmarks.includes(vi) ? t('bookmarked') : t('bookmark')}
            </GlassButton>
          </div>
        </Card>
        <div className="grid gap-3 lg:col-span-7">
          <h2 className="text-xl">{t('devotionals')}</h2>
          {DEVOTIONALS.map((d, i) => {
            const isOpen = open === i
            const read = devosRead.includes(i)
            return (
              <Card key={i}>
                <button className="flex w-full items-start justify-between gap-3 text-left" aria-expanded={isOpen} onClick={() => { setOpen(isOpen ? null : i); if (!isOpen && !read) setDevosRead((r) => [...r, i]) }}>
                  <span>
                    <span className="text-sm font-semibold text-tangerine">{d.ref}</span>
                    <span className="mt-0.5 block font-heading text-xl font-extrabold">{lang === 'id' ? d.title : d.titleEn}</span>
                  </span>
                  {read ? <Check className="size-5 text-mint" aria-label={t('read')} /> : <BookOpen className="size-5 text-muted" />}
                </button>
                {isOpen && <div className="rise mt-3 space-y-3 leading-relaxed">{(lang === 'id' ? d.id : d.en).split('\n\n').map((p, k) => <p key={k}>{p}</p>)}</div>}
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}
