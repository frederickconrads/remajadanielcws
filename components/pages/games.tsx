'use client'
import { useMemo, useState } from 'react'
import { Lock, RotateCcw, Trophy } from 'lucide-react'
import { SCRAMBLES, TRIVIA } from '@/lib/data'
import { useAuth, useCommunity, useSay, useSettings } from '@/lib/store'
import { Card, GlassButton, GlassNavLink, PageTitle, Pills } from '../ui-kit'

function shuffle<T>(items: T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function Trivia() {
  const { t } = useSettings()
  const { addGameScore } = useCommunity()
  const [qs, setQs] = useState(() => shuffle(TRIVIA).slice(0, 5))
  const [i, setI] = useState(0)
  const [sel, setSel] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  if (i >= qs.length)
    return (
      <Card className="pop text-center">
        <Trophy className="mx-auto size-12 text-amber" />
        <h2 className="mt-2 text-2xl">{t('finished')}</h2>
        <p className="text-muted">{t('score')}: {score} / {qs.length}</p>
        <GlassButton className="mt-4" tint="tangerine" onClick={() => { setQs(shuffle(TRIVIA).slice(0, 5)); setI(0); setSel(null); setScore(0) }}><RotatecwIcon />{t('play_again')}</GlassButton>
      </Card>
    )
  const q = qs[i]
  const pick = (k: number) => {
    if (sel !== null) return
    setSel(k)
    if (k === q.a) { setScore((s) => s + 1); void addGameScore('trivia', 10) }
  }
  return (
    <Card>
      <p className="mb-1 text-sm text-muted">{t('question')} {i + 1}/{qs.length}</p>
      <h2 className="mb-4 text-2xl text-balance">{q.q}</h2>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {q.o.map((o, k) => (
          <GlassButton key={o} size="lg" tint={sel === null ? 'cobalt' : k === q.a ? 'mint' : k === sel ? 'rose' : 'stone'} variant={sel !== null && (k === q.a || k === sel) ? 'solid' : 'soft'} onClick={() => pick(k)}>{o}</GlassButton>
        ))}
      </div>
      {sel !== null && <GlassButton className="mt-4" tint="tangerine" onClick={() => { setI(i + 1); setSel(null) }}>{i + 1 === qs.length ? t('finish') : t('next')}</GlassButton>}
    </Card>
  )
}
const RotatecwIcon = () => <RotateCcw className="size-4" />

function Scramble() {
  const { t } = useSettings()
  const { addGameScore } = useCommunity()
  const say = useSay()
  const [n, setN] = useState(0)
  const verse = SCRAMBLES[n % SCRAMBLES.length]
  const words = useMemo(() => shuffle(verse.text.split(' ').map((w, k) => ({ w, k }))), [verse])
  const [chosen, setChosen] = useState<number[]>([])
  const [won, setWon] = useState(false)
  const origin = verse.text.split(' ')
  const submit = (c: number[]) => {
    if (c.length === words.length) {
      const ok = c.map((k) => words[k].w).join(' ') === verse.text
      if (ok) { setWon(true); void addGameScore('scramble', 20) } else say(t('wrong_order'))
    }
  }
  const next = () => { setN(n + 1); setChosen([]); setWon(false) }
  return (
    <Card>
      <p className="mb-3 text-sm text-muted">{t('scramble_hint')}</p>
      <div className="mb-4 flex min-h-24 flex-wrap content-start gap-2 rounded-2xl bg-canvas p-3" aria-label={t('your_answer')}>
        {chosen.map((k, idx) => (
          <GlassButton key={k} size="sm" tint="mint" disabled={won} onClick={() => setChosen(chosen.filter((x) => x !== k))} aria-label={`${words[k].w} (${idx + 1})`}>{words[k].w}</GlassButton>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {words.map((o, k) => !chosen.includes(k) && (
          <GlassButton key={k} size="sm" tint="cobalt" variant="soft" onClick={() => { const c = [...chosen, k]; setChosen(c); submit(c) }}>{o.w}</GlassButton>
        ))}
      </div>
      {won && (
        <div className="pop mt-4 rounded-2xl bg-mint/15 p-4"><b>{verse.ref}</b> · +20 {t('points')}<br /><GlassButton className="mt-3" size="sm" tint="tangerine" onClick={next}>{t('next')}</GlassButton></div>
      )}
      {!won && <GlassButton className="mt-4" size="sm" tint="stone" variant="soft" onClick={() => setChosen([])}><RotateCcw className="size-4" />{t('reset')}</GlassButton>}
      <p className="sr-only">{origin.length}</p>
    </Card>
  )
}

function Guess() {
  const { t } = useSettings()
  const { songs, addGameScore } = useCommunity()
  const [roundSeed, setRoundSeed] = useState(0)
  const rounds = useMemo(
    () => shuffle(songs.filter((s) => s.lyrics.trim().length > 0)).slice(0, Math.min(5, songs.length)),
    [songs, roundSeed],
  )
  const [i, setI] = useState(0)
  const [sel, setSel] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const s = rounds[i]
  const opts = useMemo(
    () => (s ? shuffle([s, ...shuffle(songs.filter((x) => x.id !== s.id)).slice(0, Math.min(3, Math.max(0, songs.length - 1)))]) : []),
    [s, songs],
  )

  if (rounds.length === 0) return <Card><p className="text-muted">{t('no_results')}</p></Card>
  if (!s)
    return (
      <Card className="pop text-center">
        <Trophy className="mx-auto size-12 text-amber" />
        <h2 className="mt-2 text-2xl">{t('finished')}</h2>
        <p className="text-muted">{t('score')}: {score} / {rounds.length}</p>
        <GlassButton className="mt-4" tint="tangerine" onClick={() => { setRoundSeed((r) => r + 1); setI(0); setSel(null); setScore(0) }}><RotatecwIcon />{t('play_again')}</GlassButton>
      </Card>
    )

  const lines = s.lyrics.split('\n').map((l) => l.replace(/\[[^\]]+\]/g, '').trim()).filter(Boolean)
  const nonTitleLine = lines.find((l) => !l.toLowerCase().includes(s.title.toLowerCase()))
  const line = nonTitleLine ?? lines[1] ?? lines[0] ?? s.title
  return (
    <Card>
      <p className="mb-1 text-sm text-muted">{t('question')} {i + 1}/{rounds.length} · {t('guess_hint')}</p>
      <p className="mb-5 rounded-2xl bg-canvas p-5 font-heading text-2xl font-extrabold text-balance">&ldquo;{line}…&rdquo;</p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {opts.map((o, k) => (
          <GlassButton key={o.id} size="lg" tint={sel === null ? 'cobalt' : o.id === s.id ? 'mint' : k === sel ? 'rose' : 'stone'} variant={sel !== null && (o.id === s.id || k === sel) ? 'solid' : 'soft'}
            onClick={() => { if (sel === null) { setSel(k); if (o.id === s.id) { setScore((sc) => sc + 1); void addGameScore('guess', 10) } } }}>{o.title}</GlassButton>
        ))}
      </div>
      {sel !== null && <GlassButton className="mt-4" tint="tangerine" onClick={() => { setI(i + 1); setSel(null) }}>{i + 1 === rounds.length ? t('finish') : t('next')}</GlassButton>}
    </Card>
  )
}

export function GamesPage() {
  const { t } = useSettings()
  const { gamesUnlocked } = useAuth()
  const { points } = useCommunity()
  const [g, setG] = useState<'trivia' | 'scramble' | 'guess'>('trivia')
  if (!gamesUnlocked)
    return (
      <Card className="mx-auto max-w-lg text-center">
        <Lock className="mx-auto size-12 text-amber" />
        <h1 className="mt-3 text-2xl text-balance">{t('games_locked')}</h1>
        <p className="mb-5 mt-2 text-muted">{t('games_locked_desc')}</p>
        <GlassNavLink href="/attendance" size="lg" tint="mint">{t('go_attendance')}</GlassNavLink>
      </Card>
    )
  const total = points.trivia + points.scramble + points.guess
  return (
    <div className="rise">
      <PageTitle title={t('nav_games')} sub={t('games_sub')} action={<div className="flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 font-heading font-extrabold"><Trophy className="size-5 text-amber" />{total} {t('points')}</div>} />
      <div className="mb-5"><Pills value={g} onChange={setG} tint="mint" items={[{ k: 'trivia', label: `${t('g_trivia')} · ${points.trivia}` }, { k: 'scramble', label: `${t('g_scramble')} · ${points.scramble}` }, { k: 'guess', label: `${t('g_guess')} · ${points.guess}` }]} /></div>
      <div className="mx-auto max-w-2xl md:mx-0">{g === 'trivia' ? <Trivia /> : g === 'scramble' ? <Scramble /> : <Guess />}</div>
    </div>
  )
}
