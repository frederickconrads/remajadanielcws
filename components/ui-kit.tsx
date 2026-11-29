'use client'
import { useEffect, useRef, useState, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ComponentProps, type InputHTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { Eye, EyeOff, TriangleAlert, X } from 'lucide-react'
import { AVATAR_COLORS, DISCIPLES, roleMeta, type Role } from '@/lib/data'
import { useSettings } from '@/lib/store'

const TINTS = { tangerine: '#F97316', cobalt: '#2563EB', mint: '#10B981', amber: '#F59E0B', stone: '#78716C', rose: '#E11D48' }
export type Tint = keyof typeof TINTS

type GlassStyleOpts = {
  tint?: Tint
  /** solid/soft = playful glass (default UI); flat = calm solid for forms (auth, settings) */
  variant?: 'solid' | 'soft' | 'flat'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

function glassCls({ tint = 'tangerine', variant = 'solid', size = 'md', className = '' }: GlassStyleOpts) {
  const sz = size === 'sm' ? 'h-9 px-4 text-sm' : size === 'lg' ? 'h-14 px-7 text-base' : 'h-11 px-5 text-sm'
  const dark = variant !== 'soft' && (tint === 'amber' || tint === 'mint') ? 'dark-text' : ''
  return `glass glass-${variant} ${dark} ${sz} rounded-full ${className}`
}

type GB = ButtonHTMLAttributes<HTMLButtonElement> & GlassStyleOpts
export function GlassButton({ tint = 'tangerine', variant = 'solid', size = 'md', className = '', style, ...p }: GB) {
  return (
    <button
      type="button"
      {...p}
      style={{ ['--tint' as string]: TINTS[tint], ...style }}
      className={glassCls({ tint, variant, size, className })}
    />
  )
}

type GL = AnchorHTMLAttributes<HTMLAnchorElement> & GlassStyleOpts
export function GlassLink({ tint = 'tangerine', variant = 'solid', size = 'md', className = '', style, ...p }: GL) {
  return (
    <a
      {...p}
      style={{ ['--tint' as string]: TINTS[tint], ...style }}
      className={glassCls({ tint, variant, size, className })}
    />
  )
}

type GNL = ComponentProps<typeof Link> & GlassStyleOpts
export function GlassNavLink({ tint = 'tangerine', variant = 'solid', size = 'md', className = '', style, ...p }: GNL) {
  return (
    <Link
      {...p}
      style={{ ['--tint' as string]: TINTS[tint], ...style }}
      className={glassCls({ tint, variant, size, className })}
    />
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl border border-line bg-surface p-5 ${className}`}>{children}</div>
}

export function Avatar({ i, size = 40, anon }: { i: number; size?: number; anon?: boolean }) {
  const c = anon ? '#78716C' : AVATAR_COLORS[i % 12]
  const n = DISCIPLES[i % 12]
  const init = anon ? '?' : n.split(' ').map((w) => w[0]).join('').slice(0, 2)
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center font-heading font-extrabold text-white"
      style={{
        width: size, height: size, background: c, fontSize: size * 0.38, imageRendering: 'pixelated',
        clipPath: 'polygon(0 20%,8% 20%,8% 8%,20% 8%,20% 0,80% 0,80% 8%,92% 8%,92% 20%,100% 20%,100% 80%,92% 80%,92% 92%,80% 92%,80% 100%,20% 100%,20% 92%,8% 92%,8% 80%,0 80%)',
        boxShadow: 'inset 0 0 0 3px rgba(255,255,255,.28)',
      }}
    >
      {init}
    </span>
  )
}

export function RoleBadge({ role }: { role: Role }) {
  const { t } = useSettings()
  const m = roleMeta(role)
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold text-ink"
      style={{ background: `color-mix(in oklab, ${m.color} 20%, transparent)`, border: `1px solid color-mix(in oklab, ${m.color} 45%, transparent)` }}
    >
      <span className="size-2 rounded-full" style={{ background: m.color }} />
      {t('role_' + role)}
    </span>
  )
}

const FOCUSABLE_SEL = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    document.body.style.overflow = 'hidden'

    const raf = requestAnimationFrame(() => {
      const dlg = dialogRef.current
      if (!dlg) return
      const first = dlg.querySelector<HTMLElement>(FOCUSABLE_SEL)
      ;(first ?? dlg).focus()
    })

    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const dlg = dialogRef.current
      if (!dlg) return
      const nodes = Array.from(dlg.querySelectorAll<HTMLElement>(FOCUSABLE_SEL))
      if (nodes.length === 0) {
        e.preventDefault()
        dlg.focus()
        return
      }
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (e.shiftKey && (document.activeElement === first || !dlg.contains(document.activeElement))) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (document.activeElement === last || !dlg.contains(document.activeElement))) {
        e.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', h)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', h)
      // Another dialog may already be open (e.g. a detail modal handing off to an edit form):
      // then keep the scroll lock and don't pull focus out of that dialog.
      const otherDialogOpen = Array.from(document.querySelectorAll('[role="dialog"][aria-modal="true"]')).some((d) => d !== dialogRef.current)
      if (!otherDialogOpen) {
        document.body.style.overflow = ''
        if (prevFocus && document.contains(prevFocus)) prevFocus.focus()
      }
    }
  }, [open])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog" aria-modal="true" aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`pop max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-line bg-surface p-5 outline-none sm:rounded-3xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-md'}`}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl">{title}</h2>
          <button aria-label="Close" onClick={onClose} className="rounded-full p-2 text-muted hover:bg-canvas">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Pills<T extends string>({ items, value, onChange, tint = 'tangerine' }: { items: { k: T; label: string }[]; value: T; onChange: (k: T) => void; tint?: Tint }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {items.map((i) => (
        <GlassButton key={i.k} role="tab" aria-selected={value === i.k} size="sm" tint={tint} variant={value === i.k ? 'solid' : 'soft'} onClick={() => onChange(i.k)}>
          {i.label}
        </GlassButton>
      ))}
    </div>
  )
}

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="mb-3 block text-sm font-medium">
    <span className="mb-1.5 block text-muted">{label}</span>
    {children}
  </label>
)
export const inputCls =
  'w-full rounded-2xl border border-line bg-canvas px-4 py-2.5 text-base text-ink outline-none placeholder:text-muted focus:border-tangerine focus:ring-2 focus:ring-tangerine/30 aria-invalid:border-rose-500'

export function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl text-balance md:text-4xl">{title}</h1>
        {sub && <p className="mt-1 max-w-xl text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

/** Confirmation dialog for destructive actions (delete, moderate, reset). */
export function ConfirmDialog({
  open, title, message, confirmLabel, cancelLabel, onConfirm, onClose, tint = 'rose',
}: {
  open: boolean
  title: string
  message: ReactNode
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void | Promise<unknown>
  onClose: () => void
  tint?: Tint
}) {
  const [busy, setBusy] = useState(false)
  return (
    <Modal open={open} onClose={() => !busy && onClose()} title={title}>
      <div className="mb-5 text-muted">{message}</div>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <GlassButton variant="soft" tint="stone" onClick={onClose} disabled={busy}>{cancelLabel}</GlassButton>
        <GlassButton
          tint={tint}
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try { await onConfirm() } finally { setBusy(false); onClose() }
          }}
        >
          {confirmLabel}
        </GlassButton>
      </div>
    </Modal>
  )
}

/**
 * Password field with a show/hide toggle and a Caps Lock warning. Use inside <Field>.
 * Pass `hint` for helper text; it is linked via aria-describedby together with the Caps Lock notice.
 */
export function PasswordInput({ hint, id, className = '', onKeyUp, onKeyDown, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { hint?: string }) {
  const { t } = useSettings()
  const [visible, setVisible] = useState(false)
  const [caps, setCaps] = useState(false)
  const baseId = id ?? 'password'
  const describedBy = [hint ? `${baseId}-hint` : '', caps ? `${baseId}-caps` : ''].filter(Boolean).join(' ') || undefined
  const checkCaps = (e: ReactKeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState?.('CapsLock') ?? false)
  return (
    <>
      <span className="relative block">
        <input
          {...props}
          id={baseId}
          type={visible ? 'text' : 'password'}
          aria-describedby={describedBy}
          onKeyDown={(e) => { checkCaps(e); onKeyDown?.(e) }}
          onKeyUp={(e) => { checkCaps(e); onKeyUp?.(e) }}
          onBlur={(e) => { setCaps(false); props.onBlur?.(e) }}
          className={`${inputCls} pr-12 ${className}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t('hide_password') : t('show_password')}
          aria-pressed={visible}
          aria-controls={baseId}
          className="absolute inset-y-0 right-1.5 my-auto grid size-9 place-items-center rounded-xl text-muted transition-colors hover:bg-line/60 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink"
        >
          {visible ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
        </button>
      </span>
      {caps && (
        <span id={`${baseId}-caps`} role="status" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
          <TriangleAlert className="size-3.5" />{t('caps_lock_on')}
        </span>
      )}
      {hint && <span id={`${baseId}-hint`} className="mt-1.5 block text-xs font-normal text-muted">{hint}</span>}
    </>
  )
}
