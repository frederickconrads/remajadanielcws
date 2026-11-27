'use client'
import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BookOpen, CalendarDays, ChevronDown, Gamepad2, HandHeart, Home, Info, LayoutDashboard,
  LogIn, MoreHorizontal, Moon, Music, QrCode, RefreshCw, Sun, UserRound, Video, WifiOff,
} from 'lucide-react'
import { ROLES } from '@/lib/data'
import { isRouteActive, PAGE_PATHS, type Page } from '@/lib/routes'
import { StoreProvider, useAuth, useSettings, useToast } from '@/lib/store'
import { Avatar, Card, Field, GlassButton, GlassNavLink, Modal, Pills, RoleBadge, inputCls } from './ui-kit'

const NAV: { p: Page; k: string; Icon: typeof Home }[] = [
  { p: 'home', k: 'nav_home', Icon: Home },
  { p: 'prayer', k: 'nav_prayer', Icon: HandHeart },
  { p: 'attendance', k: 'nav_attendance', Icon: QrCode },
  { p: 'worship', k: 'nav_worship', Icon: Music },
  { p: 'media', k: 'nav_media', Icon: Video },
  { p: 'bible', k: 'nav_bible', Icon: BookOpen },
  { p: 'games', k: 'nav_games', Icon: Gamepad2 },
  { p: 'events', k: 'nav_events', Icon: CalendarDays },
  { p: 'about', k: 'nav_about', Icon: Info },
]
const DOCK: Page[] = ['home', 'prayer', 'attendance', 'worship']

function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-tangerine font-heading text-lg font-extrabold text-white" aria-hidden>R</span>
      <span className="hidden font-heading text-lg font-extrabold leading-none tracking-tight sm:inline">Remda</span>
    </span>
  )
}

export function Header() {
  const { lang, setLang, dark, setDark, t } = useSettings()
  const { role, setRole, avatar, demoMode, setLoginOpen, ready } = useAuth()
  const [roleOpen, setRoleOpen] = useState(false)

  useEffect(() => {
    if (!roleOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setRoleOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [roleOpen])

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
        <Link href={PAGE_PATHS.home} aria-label="Remda Home"><Logo /></Link>
        <div className="flex items-center gap-1.5 sm:gap-2">
          {ready && role === 'guest' && (
            <GlassButton size="sm" variant="solid" tint="tangerine" className="max-sm:!px-3" onClick={() => setLoginOpen(true)} aria-label={t('sign_in')}>
              <LogIn className="size-4" /><span className="max-sm:hidden">{t('sign_in')}</span>
            </GlassButton>
          )}
          {demoMode && ready ? (
            <div className="relative">
              <GlassButton size="sm" variant="soft" tint="cobalt" onClick={() => setRoleOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={roleOpen} aria-label={t('demo_role')}>
                <RoleBadge role={role} />
                <ChevronDown className="size-4" />
              </GlassButton>
              {roleOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setRoleOpen(false)} />
                  <div role="listbox" className="pop absolute right-0 z-50 mt-2 w-64 rounded-3xl border border-line bg-surface p-2 shadow-xl">
                    <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted">{t('demo_role')}</p>
                    {ROLES.map((r) => (
                      <button
                        key={r.key} role="option" aria-selected={role === r.key}
                        onClick={() => { setRole(r.key); setRoleOpen(false) }}
                        className={`flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left hover:bg-canvas ${role === r.key ? 'bg-canvas' : ''}`}
                      >
                        <RoleBadge role={r.key} />
                        {role === r.key && <span className="text-xs text-muted">{t('active')}</span>}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : role !== 'guest' ? (
            <span className="max-sm:hidden"><RoleBadge role={role} /></span>
          ) : null}
          <GlassButton size="sm" variant="soft" tint="amber" className="max-sm:!px-3" onClick={() => setLang(lang === 'id' ? 'en' : 'id')} aria-label={lang === 'id' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia'}>
            <span className={lang === 'id' ? 'font-extrabold' : 'opacity-50'}>ID</span>/<span className={lang === 'en' ? 'font-extrabold' : 'opacity-50'}>EN</span>
          </GlassButton>
          <GlassButton size="sm" variant="soft" tint="stone" className="!px-3" onClick={() => setDark(!dark)} aria-label={dark ? 'Light mode' : 'Dark mode'}>
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </GlassButton>
          <Link href={PAGE_PATHS.profile} aria-label={t('nav_profile')} className="hidden rounded-full sm:block">
            {role === 'guest' ? <UserRound className="size-9 rounded-full border border-line p-1.5" /> : <Avatar i={avatar} size={36} />}
          </Link>
        </div>
      </div>
      <nav aria-label="Main" className="mx-auto hidden max-w-6xl gap-1.5 overflow-x-auto px-4 pb-2.5 md:flex">
        <TopNav />
      </nav>
    </header>
  )
}

function TopNav() {
  const pathname = usePathname()
  const { t } = useSettings()
  const { isStaff } = useAuth()
  const items = [...NAV, ...(isStaff ? [{ p: 'admin' as Page, k: 'nav_admin', Icon: LayoutDashboard }] : []), { p: 'profile' as Page, k: 'nav_profile', Icon: UserRound }]
  return (
    <>
      {items.map(({ p, k, Icon }) => {
        const href = PAGE_PATHS[p]
        const active = isRouteActive(pathname, href)
        return (
          <GlassNavLink key={p} href={href} size="sm" tint="tangerine" variant={active ? 'solid' : 'soft'} aria-current={active ? 'page' : undefined} className="shrink-0">
            <Icon className="size-4" />{t(k)}
          </GlassNavLink>
        )
      })}
    </>
  )
}

export function Dock() {
  const pathname = usePathname()
  const { t } = useSettings()
  const { isStaff } = useAuth()
  const [more, setMore] = useState(false)
  const moreItems = [...NAV.filter((n) => !DOCK.includes(n.p)), ...(isStaff ? [{ p: 'admin' as Page, k: 'nav_admin', Icon: LayoutDashboard }] : []), { p: 'profile' as Page, k: 'nav_profile', Icon: UserRound }]
  const moreActive = !DOCK.some((p) => isRouteActive(pathname, PAGE_PATHS[p]))
  return (
    <>
      <nav aria-label="Dock" className="dock fixed inset-x-3 bottom-3 z-50 flex items-center justify-around rounded-[2rem] p-1.5 md:hidden">
        {DOCK.map((p) => {
          const n = NAV.find((x) => x.p === p)!
          const href = PAGE_PATHS[p]
          const act = isRouteActive(pathname, href)
          return (
            <Link key={p} href={href} aria-current={act ? 'page' : undefined}
              className={`dock-item flex min-w-[3.6rem] flex-col items-center gap-0.5 rounded-3xl px-2 py-1.5 text-[11px] font-semibold ${act ? 'bg-tangerine/20 text-ink shadow-[inset_0_1px_0_rgba(255,255,255,.7)]' : 'text-muted'}`}>
              <n.Icon className={`size-5 ${act ? 'text-tangerine' : ''}`} />{t(n.k)}
            </Link>
          )
        })}
        <button onClick={() => setMore(true)} className={`dock-item flex min-w-[3.6rem] flex-col items-center gap-0.5 rounded-3xl px-2 py-1.5 text-[11px] font-semibold ${moreActive ? 'bg-tangerine/20 text-ink' : 'text-muted'}`}>
          <MoreHorizontal className={`size-5 ${moreActive ? 'text-tangerine' : ''}`} />{t('nav_more')}
        </button>
      </nav>
      <Modal open={more} onClose={() => setMore(false)} title={t('nav_more')}>
        <div className="grid grid-cols-2 gap-2.5">
          {moreItems.map(({ p, k, Icon }) => (
            <GlassNavLink key={p} href={PAGE_PATHS[p]} variant="soft" tint="tangerine" size="lg" className="justify-start !rounded-3xl" onClick={() => setMore(false)}>
              <Icon className="size-5" />{t(k)}
            </GlassNavLink>
          ))}
        </div>
      </Modal>
    </>
  )
}

export function LoginModal() {
  const { t } = useSettings()
  const { loginOpen, setLoginOpen, loginWithPassword, registerAccount, demoMode, loginAs } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [identifier, setIdentifier] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [bday, setBday] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    if (mode === 'login') {
      await loginWithPassword(identifier, password)
    } else {
      await registerAccount({ name, email, password, bday })
    }
    setBusy(false)
  }

  return (
    <Modal open={loginOpen} onClose={() => setLoginOpen(false)} title={t('login_title')}>
      <p className="mb-4 text-sm text-muted">{t('login_desc')}</p>
      <div className="mb-4">
        <Pills value={mode} onChange={setMode} tint="cobalt" items={[{ k: 'login', label: t('login_tab') }, { k: 'register', label: t('register_tab') }]} />
      </div>
      <form onSubmit={submit} className="space-y-1">
        {mode === 'login' ? (
          <Field label={t('email_or_name')}>
            <input className={inputCls} value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="erick@remda.local" required />
          </Field>
        ) : (
          <>
            <Field label={t('display_name')}>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
            </Field>
            <Field label={t('email')}>
              <input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} required />
            </Field>
            <Field label={t('bday')}>
              <input className={inputCls} value={bday} onChange={(e) => setBday(e.target.value)} placeholder="12-14" maxLength={5} />
            </Field>
          </>
        )}
        <Field label={t('password')}>
          <input type="password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
        </Field>
        <GlassButton type="submit" size="lg" tint="tangerine" className="mt-2 w-full" disabled={busy}>
          <LogIn className="size-4" />{mode === 'login' ? t('sign_in') : t('sign_up')}
        </GlassButton>
      </form>
      {demoMode && mode === 'login' && (
        <div className="mt-4 border-t border-line pt-4">
          <p className="mb-2 text-xs font-medium text-muted">{t('demo_accounts')}</p>
          <div className="grid grid-cols-2 gap-2">
            <GlassButton size="sm" variant="soft" tint="amber" onClick={() => loginAs('newcomer')}>{t('role_newcomer')}</GlassButton>
            <GlassButton size="sm" variant="soft" tint="mint" onClick={() => loginAs('member')}>{t('role_member')}</GlassButton>
            <GlassButton size="sm" variant="soft" tint="cobalt" onClick={() => { setIdentifier('kevin@remda.local'); setPassword('remda123') }}>{t('role_team')}</GlassButton>
            <GlassButton size="sm" variant="soft" tint="tangerine" onClick={() => { setIdentifier('kak.yosia@remda.local'); setPassword('remda123') }}>{t('role_admin')}</GlassButton>
          </div>
        </div>
      )}
    </Modal>
  )
}

export function Toast() {
  const toast = useToast()
  if (!toast) return null
  return (
    <div role="status" className="pop fixed inset-x-0 bottom-28 z-[70] mx-auto w-fit max-w-[90vw] rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-canvas shadow-xl md:bottom-8">
      {toast}
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="mb-3 h-9 w-2/3 max-w-md rounded-2xl bg-line/70" />
      <div className="mb-8 h-4 w-1/2 max-w-sm rounded-full bg-line/50" />
      <div className="grid gap-5 md:grid-cols-12">
        <div className="h-56 rounded-3xl bg-line/40 md:col-span-7" />
        <div className="h-56 rounded-3xl bg-line/40 md:col-span-5" />
        <div className="h-24 rounded-3xl bg-line/30 md:col-span-12" />
      </div>
    </div>
  )
}

function LoadError() {
  const { t } = useSettings()
  const { reload } = useAuth()
  return (
    <Card className="mx-auto max-w-md text-center">
      <WifiOff className="mx-auto size-10 text-muted" />
      <h1 className="mt-3 text-2xl">{t('load_error')}</h1>
      <p className="mb-5 mt-2 text-muted">{t('load_error_desc')}</p>
      <GlassButton tint="tangerine" onClick={() => void reload()}><RefreshCw className="size-4" />{t('retry')}</GlassButton>
    </Card>
  )
}

function Main({ children }: { children: ReactNode }) {
  const { ready, loadError } = useAuth()
  return (
    <main className="mx-auto max-w-6xl px-4 pb-32 pt-6 md:pb-16 md:pt-8">
      {!ready ? <PageSkeleton /> : loadError ? <LoadError /> : children}
    </main>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <Header />
      <Main>{children}</Main>
      <Dock />
      <LoginModal />
      <Toast />
    </StoreProvider>
  )
}
