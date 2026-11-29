'use client'
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react'
import { checkResetToken, submitPasswordReset } from '@/lib/auth-client'
import type { Role } from '@/lib/data'
import { useAuth, useSettings } from '@/lib/store'
import { Field, GlassButton, PasswordInput, RoleBadge, inputCls } from '../ui-kit'

function AuthLayout({ title, sub, children, below }: { title: string; sub: string; children: ReactNode; below?: ReactNode }) {
  return (
    <div className="rise mx-auto w-full max-w-[26rem] sm:pt-4">
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-20px_rgba(0,0,0,0.25)] sm:p-8">
        <h1 className="text-[1.75rem] leading-tight">{title}</h1>
        <p className="mb-6 mt-1.5 text-muted">{sub}</p>
        {children}
      </div>
      {below}
    </div>
  )
}

function FormError({ message }: { message: string }) {
  if (!message) return null
  return (
    <p role="alert" className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />{message}
    </p>
  )
}

function FormSuccess({ message }: { message: string }) {
  return (
    <p role="status" className="mb-5 flex items-start gap-2.5 rounded-2xl border border-mint/40 bg-mint/10 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-300">
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />{message}
    </p>
  )
}

function SubmitButton({ busy, label }: { busy: boolean; label: string }) {
  const { t } = useSettings()
  return (
    <GlassButton type="submit" size="lg" variant="flat" tint="tangerine" className="mt-2 w-full !h-12" disabled={busy} aria-busy={busy}>
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {busy ? t('processing') : label}
    </GlassButton>
  )
}

function SwitchLink({ question, href, label }: { question: string; href: string; label: string }) {
  return (
    <p className="mt-6 text-center text-sm text-muted">
      {question}{' '}
      <Link href={href} className="font-semibold text-ink underline decoration-tangerine decoration-2 underline-offset-4 hover:text-tangerine">{label}</Link>
    </p>
  )
}

/* ---------------- Login ---------------- */

const DEMO_ACCOUNTS: { role: Role; email?: string }[] = [
  { role: 'newcomer' },
  { role: 'member' },
  { role: 'team', email: 'kevin@remda.local' },
  { role: 'admin', email: 'kak.yosia@remda.local' },
]

/** Dev-only quick sign-in, deliberately kept outside and below the real form. */
function DemoPanel({ busy, onPick }: { busy: boolean; onPick: (a: (typeof DEMO_ACCOUNTS)[number]) => void }) {
  const { t } = useSettings()
  return (
    <section aria-labelledby="demo-title" className="mt-8 rounded-3xl border border-dashed border-line p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="demo-title" className="font-sans text-sm font-semibold tracking-normal">{t('demo_panel_title')}</h2>
        <span className="rounded-full bg-amber/20 px-2.5 py-0.5 text-xs font-semibold">{t('demo_badge')}</span>
      </div>
      <p className="mt-1 text-xs text-muted">{t('demo_panel_note')}</p>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {DEMO_ACCOUNTS.map((a) => (
          <li key={a.role}>
            <button
              type="button"
              disabled={busy}
              onClick={() => onPick(a)}
              aria-label={`${t('sign_in_as')} ${t('role_' + a.role)}`}
              className="flex w-full items-center rounded-2xl border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:border-ink/30 hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50"
            >
              <RoleBadge role={a.role} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function LoginPage({ next, resetDone = false }: { next: string | null; resetDone?: boolean }) {
  const { t } = useSettings()
  const { loginWithPassword, loginAs, demoMode } = useAuth()
  const [forgotOpen, setForgotOpen] = useState(false)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const signIn = async (id: string, pw: string) => {
    setBusy(true)
    setError('')
    const res = await loginWithPassword(id, pw, next)
    // On success the page navigates away; keep the form disabled until then.
    if (!res.ok) { setError(res.error); setBusy(false) }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!busy) void signIn(identifier.trim(), password)
  }

  const pickDemo = (a: (typeof DEMO_ACCOUNTS)[number]) => {
    if (busy) return
    if (a.email) { void signIn(a.email, 'remda123'); return }
    setBusy(true)
    void loginAs(a.role, next)
  }

  return (
    <AuthLayout
      title={t('login_title')}
      sub={t('login_sub')}
      below={
        <>
          <SwitchLink question={t('no_account')} href="/register" label={t('register_tab')} />
          {demoMode && <DemoPanel busy={busy} onPick={pickDemo} />}
        </>
      }
    >
      {resetDone && !error && <FormSuccess message={t('reset_done_banner')} />}
      <FormError message={error} />
      <form onSubmit={submit}>
        <Field label={t('email')}>
          <input
            type="email" className={inputCls} value={identifier} onChange={(e) => setIdentifier(e.target.value)}
            autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="nama@email.com"
            required autoFocus maxLength={254} aria-invalid={error ? true : undefined} disabled={busy}
          />
        </Field>
        <div className="mb-3">
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <label htmlFor="login-password" className="text-sm font-medium text-muted">{t('password')}</label>
            <button
              type="button" onClick={() => setForgotOpen((o) => !o)} aria-expanded={forgotOpen} aria-controls="forgot-help"
              className="text-sm font-medium text-ink underline decoration-line decoration-1 underline-offset-4 hover:decoration-tangerine"
            >
              {t('forgot_password')}
            </button>
          </div>
          <PasswordInput
            id="login-password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password" required maxLength={200} aria-invalid={error ? true : undefined} disabled={busy}
          />
          {forgotOpen && (
            <p id="forgot-help" className="mt-2 flex items-start gap-2 rounded-2xl bg-canvas px-3.5 py-3 text-sm text-muted">
              <Info className="mt-0.5 size-4 shrink-0 text-cobalt" />{t('forgot_help')}
            </p>
          )}
        </div>
        <SubmitButton busy={busy} label={t('sign_in')} />
      </form>
    </AuthLayout>
  )
}

/* ---------------- Register ---------------- */

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

export function RegisterPage() {
  const { t, lang } = useSettings()
  const { registerAccount } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [month, setMonth] = useState('')
  const [day, setDay] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const monthNames = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', { month: 'long', timeZone: 'UTC' })
    return Array.from({ length: 12 }, (_, i) => fmt.format(new Date(Date.UTC(2024, i, 1))))
  }, [lang])
  const maxDay = month ? DAYS_IN_MONTH[Number(month) - 1] : 31
  const bdayIncomplete = Boolean(month) !== Boolean(day)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (bdayIncomplete) { setError(t('bday_incomplete')); return }
    setBusy(true)
    setError('')
    const bday = month && day ? `${month}-${day}` : undefined
    const res = await registerAccount({ name: name.trim(), email: email.trim(), password, bday })
    if (!res.ok) { setError(res.error); setBusy(false) }
  }

  const selectCls = `${inputCls} appearance-none bg-[length:1rem] bg-[right_0.9rem_center] bg-no-repeat pr-10`
  const chevron = { backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236b645c' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }

  return (
    <AuthLayout
      title={t('register_title')}
      sub={t('register_sub')}
      below={<SwitchLink question={t('have_account')} href="/login" label={t('sign_in')} />}
    >
      <FormError message={error} />
      <form onSubmit={submit}>
        <Field label={t('display_name')}>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" required minLength={2} maxLength={60} autoFocus disabled={busy} />
        </Field>
        <Field label={t('email')}>
          <input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="nama@email.com" required maxLength={254} disabled={busy} />
        </Field>

        <fieldset className="mb-3" disabled={busy}>
          <legend className="mb-1.5 text-sm font-medium text-muted">{t('bday_optional')}</legend>
          <div className="grid grid-cols-[1fr_8.5rem] gap-2">
            <select aria-label={t('month')} value={month} onChange={(e) => { setMonth(e.target.value); if (Number(day) > DAYS_IN_MONTH[Number(e.target.value) - 1]) setDay('') }} className={selectCls} style={chevron} aria-invalid={bdayIncomplete && !month ? true : undefined}>
              <option value="">{t('month')}</option>
              {monthNames.map((m, i) => <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>)}
            </select>
            <select aria-label={t('day')} value={day} onChange={(e) => setDay(e.target.value)} className={selectCls} style={chevron} aria-invalid={bdayIncomplete && !day ? true : undefined}>
              <option value="">{t('day')}</option>
              {Array.from({ length: maxDay }, (_, i) => String(i + 1).padStart(2, '0')).map((d) => <option key={d} value={d}>{Number(d)}</option>)}
            </select>
          </div>
          <p className="mt-1.5 text-xs text-muted">{t('bday_help')}</p>
        </fieldset>

        <Field label={t('password')}>
          <PasswordInput
            id="register-password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password" required minLength={6} maxLength={200} hint={t('password_hint')} disabled={busy}
          />
        </Field>

        <p className="mb-5 mt-1 text-sm text-muted text-pretty">{t('register_note')}</p>
        <SubmitButton busy={busy} label={t('sign_up')} />
      </form>
    </AuthLayout>
  )
}

/* ---------------- Reset password (link from staff) ---------------- */

export function ResetPasswordPage({ token }: { token: string }) {
  const { t } = useSettings()
  const [check, setCheck] = useState<'loading' | 'invalid' | { name: string }>('loading')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    if (!token) { setCheck('invalid'); return }
    void checkResetToken(token).then((r) => { if (live) setCheck(r.valid && r.name ? { name: r.name } : 'invalid') })
    return () => { live = false }
  }, [token])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (password !== confirm) { setError(t('password_mismatch')); return }
    setBusy(true)
    setError('')
    const res = await submitPasswordReset(token, password)
    if (res.ok) { window.location.assign('/login?reset=1'); return }
    setError(res.error)
    setBusy(false)
  }

  if (check === 'loading') {
    return (
      <AuthLayout title={t('reset_title')} sub={t('reset_checking')}>
        <div className="h-32 animate-pulse rounded-2xl bg-line/40" aria-busy="true" />
      </AuthLayout>
    )
  }

  if (check === 'invalid') {
    return (
      <AuthLayout title={t('reset_invalid_title')} sub={t('reset_invalid_desc')} below={<SwitchLink question={t('have_account')} href="/login" label={t('sign_in')} />}>
        <p className="flex items-start gap-2 rounded-2xl bg-canvas px-3.5 py-3 text-sm text-muted">
          <Info className="mt-0.5 size-4 shrink-0 text-cobalt" />{t('forgot_help')}
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title={t('reset_title')} sub={`${t('greet')}, ${check.name}. ${t('reset_sub')}`}>
      <FormError message={error} />
      <form onSubmit={submit}>
        <Field label={t('new_password')}>
          <PasswordInput
            id="reset-password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password" required minLength={6} maxLength={200} hint={t('password_hint')} autoFocus disabled={busy}
          />
        </Field>
        <Field label={t('confirm_password')}>
          <PasswordInput
            id="reset-password-confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password" required minLength={6} maxLength={200} disabled={busy}
            aria-invalid={confirm && confirm !== password ? true : undefined}
          />
        </Field>
        <SubmitButton busy={busy} label={t('reset_submit')} />
      </form>
    </AuthLayout>
  )
}
