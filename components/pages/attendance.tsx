'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import jsQR from 'jsqr'
import { Camera, CheckCircle2, Flame, Monitor, RefreshCw, ShieldCheck, X } from 'lucide-react'
import { useAuth, useSettings } from '@/lib/store'
import { Card, GlassButton, PageTitle, RoleBadge, inputCls } from '../ui-kit'

const COLORS = ['#F97316', '#2563EB', '#10B981', '#F59E0B']

function Celebrate({ streak, promoted }: { streak: number; promoted: boolean }) {
  const { t } = useSettings()
  return (
    <Card className="pop relative overflow-hidden text-center">
      {Array.from({ length: 24 }).map((_, i) => (
        <span key={i} className="confetti" style={{ left: `${(i * 4.3) % 100}%`, background: COLORS[i % 4], animationDelay: `${(i % 6) * 0.12}s`, borderRadius: i % 2 ? 9999 : 2 }} />
      ))}
      <CheckCircle2 className="mx-auto size-16 text-mint" />
      <h2 className="mt-3 text-2xl">{t('checkin_success')}</h2>
      <p className="mt-1 text-muted">{t('streak')}: <b className="text-ink">{streak}</b> {t('weeks')}</p>
      {promoted && <p className="mx-auto mt-3 max-w-sm rounded-2xl bg-mint/15 p-3 text-sm font-medium">{t('promoted')}</p>}
    </Card>
  )
}

function Scanner({ onCode, onClose }: { onCode: (c: string) => void; onClose: () => void }) {
  const { t } = useSettings()
  const video = useRef<HTMLVideoElement>(null)
  const [err, setErr] = useState('')
  const onCodeRef = useRef(onCode)
  const camErrRef = useRef(t('cam_error'))
  onCodeRef.current = onCode
  camErrRef.current = t('cam_error')

  useEffect(() => {
    let stream: MediaStream | null = null
    let raf = 0
    let live = true
    let lastScan = 0
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!navigator.mediaDevices?.getUserMedia) {
      setErr(camErrRef.current)
      return
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' } } })
      .then((s) => {
        stream = s
        const v = video.current
        if (!v || !live) { s.getTracks().forEach((x) => x.stop()); return }
        v.srcObject = s
        v.play().catch(() => setErr(camErrRef.current))
        const loop = () => {
          if (!live) return
          const now = Date.now()
          if (now - lastScan >= 200 && v.readyState === v.HAVE_ENOUGH_DATA && ctx && v.videoWidth > 0) {
            lastScan = now
            const scale = Math.min(1, 640 / v.videoWidth)
            canvas.width = Math.round(v.videoWidth * scale)
            canvas.height = Math.round(v.videoHeight * scale)
            ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
            const r = jsQR(img.data, img.width, img.height)
            if (r?.data) { onCodeRef.current(r.data); return }
          }
          raf = requestAnimationFrame(loop)
        }
        loop()
      })
      .catch(() => setErr(camErrRef.current))
    return () => { live = false; cancelAnimationFrame(raf); stream?.getTracks().forEach((x) => x.stop()) }
  }, [])
  return (
    <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-3xl bg-black">
      <video ref={video} playsInline muted className="size-full object-cover" />
      <div className="pointer-events-none absolute inset-8 rounded-3xl border-4 border-white/90">
        <span className="scanline absolute inset-x-2 h-0.5 bg-tangerine" />
      </div>
      {err && <p className="absolute inset-x-4 bottom-4 rounded-2xl bg-black/70 p-3 text-center text-sm text-white">{err}</p>}
      <button aria-label="Close" onClick={onClose} className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white"><X className="size-5" /></button>
    </div>
  )
}

export function AttendancePage() {
  const { t } = useSettings()
  const { role, streak, checkedIn, checkIn, isStaff, setRole, requireLogin, demoMode, activeSession, rotateAttendanceSession } = useAuth()
  const [scan, setScan] = useState(false)
  const [pin, setPin] = useState('')
  const [done, setDone] = useState<{ promoted: boolean } | null>(null)

  const doCheck = useCallback(async (payload: { qrToken?: string; pin?: string; simulate?: boolean }) => {
    const res = await checkIn(payload)
    if (res.ok) setDone({ promoted: res.promoted })
    return res.ok
  }, [checkIn])

  const onCode = useCallback((c: string) => {
    setScan(false)
    void doCheck({ qrToken: c.trim() })
  }, [doCheck])

  const submitPin = async () => {
    if (await doCheck({ pin })) setPin('')
  }
  useEffect(() => { if (role === 'newcomer' && !checkedIn) setDone(null) }, [role, checkedIn])

  const status = role === 'guest' ? 'guest' : role === 'newcomer' ? 'newcomer' : 'verified'
  return (
    <div className="rise">
      <PageTitle title={t('nav_attendance')} sub={t('attend_sub')} />
      <div className="grid gap-5 md:grid-cols-2">
        <div className="grid content-start gap-5">
          <Card className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="grid size-14 place-items-center rounded-2xl bg-tangerine/15"><Flame className="size-7 text-tangerine" /></span>
              <div>
                <p className="font-heading text-4xl font-extrabold">{streak}</p>
                <p className="text-sm text-muted">{t('streak')} · {t('weeks')}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="mb-1 flex items-center justify-end gap-1.5 text-sm text-muted"><ShieldCheck className="size-4" />{t('verification')}</p>
              {status === 'verified' ? <RoleBadge role={role} /> : <span className="rounded-full bg-amber/20 px-3 py-1 text-xs font-semibold">{t(status === 'guest' ? 'not_logged' : 'not_verified')}</span>}
            </div>
          </Card>

          {isStaff && !activeSession && (
            <Card className="text-center">
              <h2 className="mb-1 text-xl">{t('admin_qr')}</h2>
              <p className="mb-4 text-sm text-muted">{t('admin_qr_sub')}</p>
              <GlassButton tint="cobalt" onClick={() => void rotateAttendanceSession()}><RefreshCw className="size-4" />{t('rotate_qr')}</GlassButton>
            </Card>
          )}
          {isStaff && activeSession && (() => {
            const expired = new Date(activeSession.expiresAt).getTime() <= Date.now()
            return (
            <Card className="text-center">
              <h2 className="mb-1 text-xl">{t('admin_qr')}</h2>
              <p className="mb-4 text-sm text-muted">{t('admin_qr_sub')}</p>
              {expired && <p className="mx-auto mb-4 w-fit rounded-full bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400">{t('session_expired')}</p>}
              <div className={`mx-auto w-fit rounded-3xl bg-white p-5 ${expired ? 'opacity-30 grayscale' : ''}`}><QRCodeSVG value={activeSession.qrToken} size={240} level="M" /></div>
              <p className="mt-4 text-sm text-muted">{t('service_pin')}</p>
              <p className="font-heading text-5xl font-extrabold tracking-[0.3em]">{activeSession.pin}</p>
              <p className="mt-2 text-xs text-muted">{t('session_expires')}: {new Date(activeSession.expiresAt).toLocaleString('id-ID')}</p>
              <GlassButton size="sm" tint="cobalt" variant={expired ? 'solid' : 'soft'} className="mt-4" onClick={() => void rotateAttendanceSession()}>
                <RefreshCw className="size-4" />{t('rotate_qr')}
              </GlassButton>
            </Card>
            )
          })()}
        </div>

        <div className="grid content-start gap-5">
          {done ? (
            <Celebrate streak={streak} promoted={done.promoted} />
          ) : checkedIn ? (
            <Card className="text-center"><CheckCircle2 className="mx-auto size-12 text-mint" /><p className="mt-2 font-semibold">{t('already_checked')}</p></Card>
          ) : null}

          <Card>
            <h2 className="mb-4 text-xl">{t('checkin_now')}</h2>

            <div className="md:hidden">
              {scan ? (
                <Scanner onCode={onCode} onClose={() => setScan(false)} />
              ) : (
                <GlassButton size="lg" tint="tangerine" className="w-full" onClick={() => { if (requireLogin()) setScan(true) }}>
                  <Camera className="size-5" />{t('open_camera')}
                </GlassButton>
              )}
            </div>
            <div className="hidden items-start gap-3 rounded-2xl bg-canvas p-4 text-sm md:flex">
              <Monitor className="mt-0.5 size-5 shrink-0 text-cobalt" />
              <p>{t('desktop_note')}</p>
            </div>

            {demoMode && (
              <GlassButton size="md" tint="cobalt" variant="soft" className="mt-3 w-full" onClick={() => { if (requireLogin()) void doCheck({ simulate: true }) }}>
                {t('simulate_scan')}
              </GlassButton>
            )}

            <div className="mt-5 border-t border-line pt-5">
              <label htmlFor="pin" className="mb-2 block text-sm font-medium text-muted">{t('service_pin')} <span className="opacity-70">({t('demo_pin')})</span></label>
              <div className="flex gap-2">
                <input id="pin" inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={(e) => e.key === 'Enter' && void submitPin()} placeholder="••••" className={`${inputCls} text-center font-heading text-2xl tracking-[0.5em]`} />
                <GlassButton tint="mint" disabled={pin.length < 4} onClick={() => void submitPin()}>{t('submit')}</GlassButton>
              </div>
            </div>
          </Card>
          {demoMode && role === 'member' && (
            <GlassButton size="sm" variant="soft" tint="stone" className="justify-self-start" onClick={() => void setRole('newcomer')}>{t('reset_demo')}</GlassButton>
          )}
        </div>
      </div>
    </div>
  )
}
