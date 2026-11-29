'use client'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  DEVOTIONALS, VERSES,
  type EventT, type GroupT, type Mail, type Member, type PPT, type Prayer, type Role, type Song, type Vid,
} from './data'
import { D } from './i18n'
import { patchStorage, readStorage } from './persistence'
import { loginHref, safeNextPath } from './routes'
import type { ActiveSessionInfo, AdminOverview } from './server/queries'

export type BootstrapData = {
  me: {
    id: string
    name: string
    email: string
    role: Role
    avatar: number
    bday: string
    bio: string
    streak: number
    groupId: number | null
    checkedIn: boolean
  } | null
  demoMode: boolean
  members: Member[]
  prayers: Prayer[]
  songs: Song[]
  ppts: PPT[]
  podcasts: Vid[]
  testimonies: Vid[]
  events: EventT[]
  rsvp: number[]
  mails: Mail[]
  sent: { to: string; text: string }[]
  bookmarks: number[]
  points: { trivia: number; scramble: number; guess: number }
  activeSession: ActiveSessionInfo | null
  adminOverview: AdminOverview | null
  groups: GroupT[]
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  })
  const data = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) {
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status)
  }
  return data
}

/** Full-page navigation: re-runs proxy.ts and re-bootstraps the store with the new session. */
function hardNavigate(path: string) {
  window.location.assign(path)
}

function currentPath() {
  return `${window.location.pathname}${window.location.search}`
}

/* ---------------- Toast ---------------- */
const ToastStateCtx = createContext<string | null>(null)
const ToastSayCtx = createContext<(m: string) => void>(() => {})

function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  const say = useCallback((m: string) => {
    setToast(m)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), 2600)
  }, [])

  return (
    <ToastSayCtx.Provider value={say}>
      <ToastStateCtx.Provider value={toast}>{children}</ToastStateCtx.Provider>
    </ToastSayCtx.Provider>
  )
}

export const useToast = () => useContext(ToastStateCtx)
export const useSay = () => useContext(ToastSayCtx)

/* ---------------- Settings (Lang & Theme) ---------------- */
function useSettingsValue() {
  const [lang, setLang] = useState<'id' | 'en'>('id')
  const [dark, setDark] = useState(false)
  // State (not a ref) so the sync effect below only runs once saved prefs are applied;
  // otherwise it would briefly strip the `dark` class set by the pre-paint script in layout.tsx.
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const d = readStorage()
    if (d.lang === 'id' || d.lang === 'en') setLang(d.lang)
    if (typeof d.dark === 'boolean') setDark(d.dark)
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.lang = lang
    patchStorage({ lang, dark })
  }, [dark, lang, hydrated])

  const t = useCallback((k: string) => D[lang][k] ?? D.id[k] ?? k, [lang])

  return useMemo(() => ({ lang, setLang, dark, setDark, t }), [lang, dark, t])
}

const SettingsCtx = createContext<ReturnType<typeof useSettingsValue> | null>(null)
function SettingsProvider({ children }: { children: ReactNode }) {
  const v = useSettingsValue()
  return <SettingsCtx.Provider value={v}>{children}</SettingsCtx.Provider>
}
export const useSettings = () => useContext(SettingsCtx)!

/* ---------------- Backend-Synced App State ---------------- */
function useBackendStore() {
  const { lang, t } = useSettings()
  const say = useSay()

  // Initial state is intentionally empty/guest: real data always comes from /api/bootstrap.
  // (Seeding the client with demo data caused a flash of a fake identity before bootstrap.)
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [demoMode, setDemoMode] = useState(false)

  const [meId, setMeId] = useState<string | null>(null)
  const [role, setRoleState] = useState<Role>('guest')
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [avatar, setAvatar] = useState(0)
  const [streak, setStreak] = useState(0)
  const [checkedIn, setCheckedIn] = useState(false)

  const [members, setMembers] = useState<Member[]>([])
  const [prayers, setPrayers] = useState<Prayer[]>([])
  const [songs, setSongs] = useState<Song[]>([])
  const [ppts, setPpts] = useState<PPT[]>([])
  const [podcasts, setPodcasts] = useState<Vid[]>([])
  const [testimonies, setTestimonies] = useState<Vid[]>([])
  const [events, setEvents] = useState<EventT[]>([])
  const [rsvp, setRsvp] = useState<number[]>([])
  const [mails, setMails] = useState<Mail[]>([])
  const [sent, setSent] = useState<{ to: string; text: string }[]>([])
  const [bookmarks, setBookmarks] = useState<number[]>([])
  const [points, setPoints] = useState({ trivia: 0, scramble: 0, guess: 0 })
  const [activeSession, setActiveSession] = useState<ActiveSessionInfo | null>(null)
  const [adminOverview, setAdminOverview] = useState<AdminOverview | null>(null)
  const [groups, setGroups] = useState<GroupT[]>([])
  const [myGroupId, setMyGroupId] = useState<number | null>(null)

  const [versesSeen, setVersesSeen] = useState(0)
  const [devosRead, setDevosRead] = useState<number[]>([])
  const readingHydrated = useRef(false)

  const applyBootstrap = useCallback((b: BootstrapData) => {
    setDemoMode(b.demoMode)
    if (b.me) {
      setMeId(b.me.id)
      setRoleState(b.me.role)
      setName(b.me.name)
      setBio(b.me.bio)
      setAvatar(b.me.avatar)
      setStreak(b.me.streak)
      setCheckedIn(b.me.checkedIn)
    } else {
      setMeId(null)
      setRoleState('guest')
      setName('Guest')
      setBio('')
      setAvatar(0)
      setStreak(0)
      setCheckedIn(false)
    }
    setMembers(b.members)
    setPrayers(b.prayers)
    setSongs(b.songs)
    setPpts(b.ppts)
    setPodcasts(b.podcasts)
    setTestimonies(b.testimonies)
    setEvents(b.events)
    setRsvp(b.rsvp)
    setMails(b.mails)
    setSent(b.sent)
    setBookmarks(b.bookmarks)
    setPoints(b.points)
    setActiveSession(b.activeSession)
    setAdminOverview(b.adminOverview)
    setGroups(b.groups)
    setMyGroupId(b.me?.groupId ?? null)
    setLoadError(false)
    setReady(true)
  }, [])

  const reload = useCallback(() => {
    return apiJson<BootstrapData>('/api/bootstrap', { cache: 'no-store' })
      .then(applyBootstrap)
      .catch(() => { setLoadError(true); setReady(true) })
  }, [applyBootstrap])

  useEffect(() => {
    const d = readStorage()
    if (typeof d.versesSeen === 'number') setVersesSeen(d.versesSeen)
    if (Array.isArray(d.devosRead)) setDevosRead(d.devosRead)
    readingHydrated.current = true
    void reload()
  }, [reload])

  useEffect(() => {
    if (!readingHydrated.current) return
    patchStorage({ versesSeen, devosRead })
  }, [versesSeen, devosRead])

  const runAction = useCallback(async <T = BootstrapData>(fn: () => Promise<T>, onError?: (err: Error) => void): Promise<T | null> => {
    try {
      return await fn()
    } catch (e) {
      // Session expired/revoked while the page was open → back to login, then return here.
      if (e instanceof ApiError && e.status === 401) {
        hardNavigate(loginHref(currentPath()))
        return null
      }
      const err = e instanceof Error ? e : new Error('Request failed')
      if (onError) onError(err)
      else say(err.message)
      return null
    }
  }, [say])

  const requireLogin = useCallback(() => {
    if (role === 'guest' || !meId) { hardNavigate(loginHref(currentPath())); return false }
    return true
  }, [meId, role])

  /** Demo only: switch the seeded `me` account's role. "guest" signs out and leaves the app. */
  const setRole = useCallback(async (r: Role) => {
    const data = await runAction(() =>
      apiJson<BootstrapData>('/api/auth/demo-role', { method: 'POST', body: JSON.stringify({ role: r }) }),
    )
    if (!data) return
    if (r === 'guest') { hardNavigate('/welcome'); return }
    applyBootstrap(data)
    say(`${t('role_now')}: ${D[lang]['role_' + r]}`)
  }, [applyBootstrap, lang, runAction, say, t])

  /** Demo only (login page quick buttons): sign in as the seeded account with role `r`. */
  const loginAs = useCallback(async (r: Role, next?: string | null) => {
    const data = await runAction(() =>
      apiJson<BootstrapData>('/api/auth/demo-role', { method: 'POST', body: JSON.stringify({ role: r }) }),
    )
    if (data) hardNavigate(safeNextPath(next))
  }, [runAction])

  type AuthResult = { ok: true } | { ok: false; error: string }

  /** On success navigates into the app (to `next` when it is a safe in-app path). */
  const loginWithPassword = useCallback(async (email: string, password: string, next?: string | null): Promise<AuthResult> => {
    let error = ''
    const data = await runAction(
      () => apiJson<BootstrapData>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
      (err) => { error = err.message },
    )
    if (!data) return { ok: false, error }
    hardNavigate(safeNextPath(next))
    return { ok: true }
  }, [runAction])

  const registerAccount = useCallback(async (payload: { name: string; email: string; password: string; bday?: string }): Promise<AuthResult> => {
    let error = ''
    const data = await runAction(
      () => apiJson<BootstrapData>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
      (err) => { error = err.message },
    )
    if (!data) return { ok: false, error }
    hardNavigate('/')
    return { ok: true }
  }, [runAction])

  /** Change own password; other devices are signed out, this one stays signed in. */
  const changePassword = useCallback(async (current: string, next: string): Promise<AuthResult> => {
    let error = ''
    const data = await runAction(
      () => apiJson<{ ok: true }>('/api/profile/password', { method: 'POST', body: JSON.stringify({ current, next }) }),
      (err) => { error = err.message },
    )
    if (!data) return { ok: false, error }
    say(t('password_changed'))
    return { ok: true }
  }, [runAction, say, t])

  /** Staff: one-time reset link for a member (shared privately, valid 24 h). */
  const createResetLink = useCallback(async (memberId: string) => {
    return runAction(() =>
      apiJson<{ url: string; expiresAt: string; name: string }>(`/api/admin/members/${memberId}/password-reset`, { method: 'POST' }),
    )
  }, [runAction])

  const logout = useCallback(async () => {
    const data = await runAction(() => apiJson<BootstrapData>('/api/auth/logout', { method: 'POST' }))
    if (data) hardNavigate('/welcome')
  }, [runAction])

  const updateProfile = useCallback(async (patch: { name?: string; bio?: string; avatar?: number }) => {
    const data = await runAction(() =>
      apiJson<BootstrapData>('/api/profile', { method: 'PATCH', body: JSON.stringify(patch) }),
    )
    if (data) applyBootstrap(data)
  }, [applyBootstrap, runAction])

  const checkIn = useCallback(async (payload: { qrToken?: string; pin?: string; simulate?: boolean }): Promise<{ ok: boolean; promoted: boolean }> => {
    if (!requireLogin()) return { ok: false, promoted: false }
    if (checkedIn) { say(t('already_checked')); return { ok: false, promoted: false } }
    const res = await runAction(() =>
      apiJson<{ promoted: boolean; bootstrap: BootstrapData }>('/api/attendance/checkin', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    )
    if (!res) return { ok: false, promoted: false }
    applyBootstrap(res.bootstrap)
    return { ok: true, promoted: res.promoted }
  }, [applyBootstrap, checkedIn, requireLogin, runAction, say, t])

  const rotateAttendanceSession = useCallback(async () => {
    const data = await runAction(() =>
      apiJson<BootstrapData>('/api/attendance/session', { method: 'POST', body: JSON.stringify({}) }),
    )
    if (data) {
      applyBootstrap(data)
      say(t('qr_rotated'))
    }
  }, [applyBootstrap, runAction, say, t])

  const roleOf = useCallback(
    (id: string): Role => (id === meId ? role : members.find((m) => m.id === id)?.role ?? 'member'),
    [meId, members, role],
  )

  const setMemberRole = useCallback(async (id: string, r: Role) => {
    const data = await runAction(() =>
      apiJson<BootstrapData>(`/api/admin/members/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role: r }) }),
    )
    if (data) {
      applyBootstrap(data)
      const targetName = members.find((m) => m.id === id)?.name ?? id
      say(`${targetName} → ${D[lang]['role_' + r]}`)
    }
  }, [applyBootstrap, lang, members, runAction, say])

  /** `scope: 'group'` posts to the member's small group only. */
  const addPrayer = useCallback(async (payload: { text: string; cat: Prayer['cat']; anon: boolean; scope?: 'all' | 'group' }) => {
    if (!requireLogin()) return false
    const data = await runAction(() =>
      apiJson<BootstrapData>('/api/prayers', { method: 'POST', body: JSON.stringify(payload) }),
    )
    if (data) { applyBootstrap(data); say(t('prayer_posted')); return true }
    return false
  }, [applyBootstrap, requireLogin, runAction, say, t])

  const togglePray = useCallback(async (id: number) => {
    if (!requireLogin()) return
    const data = await runAction(() => apiJson<BootstrapData>(`/api/prayers/${id}/pray`, { method: 'POST' }))
    if (data) applyBootstrap(data)
  }, [applyBootstrap, requireLogin, runAction])

  const addPrayerComment = useCallback(async (id: number, text: string) => {
    if (!requireLogin() || !text.trim()) return false
    const data = await runAction(() =>
      apiJson<BootstrapData>(`/api/prayers/${id}/comment`, { method: 'POST', body: JSON.stringify({ text }) }),
    )
    if (data) { applyBootstrap(data); return true }
    return false
  }, [applyBootstrap, requireLogin, runAction])

  const addPrayerUpdate = useCallback(async (id: number, text: string, answered = false) => {
    if (!requireLogin() || !text.trim()) return false
    const data = await runAction(() =>
      apiJson<BootstrapData>(`/api/prayers/${id}/update`, { method: 'POST', body: JSON.stringify({ text, answered }) }),
    )
    if (data) { applyBootstrap(data); if (answered) say(t('answered')); return true }
    return false
  }, [applyBootstrap, requireLogin, runAction, say, t])

  const reportPrayer = useCallback(async (id: number) => {
    if (!requireLogin()) return
    const data = await runAction(() =>
      apiJson<BootstrapData>(`/api/prayers/${id}/report`, { method: 'POST', body: JSON.stringify({}) }),
    )
    if (data) { applyBootstrap(data); say(t('reported')) }
  }, [applyBootstrap, requireLogin, runAction, say, t])

  const deletePrayer = useCallback(async (id: number) => {
    const data = await runAction(() => apiJson<BootstrapData>(`/api/prayers/${id}`, { method: 'DELETE' }))
    if (data) { applyBootstrap(data); say(t('deleted')) }
  }, [applyBootstrap, runAction, say, t])

  const saveSong = useCallback(async (song: Partial<Song>) => {
    const data = await runAction(() =>
      apiJson<BootstrapData>('/api/songs', { method: 'POST', body: JSON.stringify(song) }),
    )
    if (data) { applyBootstrap(data); say(t('song_saved')); return true }
    return false
  }, [applyBootstrap, runAction, say, t])

  const addMedia = useCallback(async (payload: { kind: 'ppt' | 'pod' | 'vid'; title: string; url: string }) => {
    const data = await runAction(() =>
      apiJson<BootstrapData>('/api/media', { method: 'POST', body: JSON.stringify(payload) }),
    )
    if (data) { applyBootstrap(data); say(t('media_added')); return true }
    return false
  }, [applyBootstrap, runAction, say, t])

  /** Staff: create (no id) or update an event. Times are ISO strings (WIB inputs converted by the form). */
  const saveEvent = useCallback(async (input: { id?: number; title: string; place: string; desc: string; startsAt: string; endsAt: string | null }) => {
    const { id, ...body } = input
    let error = ''
    const data = await runAction(
      () => apiJson<BootstrapData>(id ? `/api/events/${id}` : '/api/events', { method: id ? 'PATCH' : 'POST', body: JSON.stringify(body) }),
      (err) => { error = err.message },
    )
    if (!data) return { ok: false as const, error }
    applyBootstrap(data)
    say(t('event_saved'))
    return { ok: true as const }
  }, [applyBootstrap, runAction, say, t])

  const deleteEvent = useCallback(async (id: number) => {
    const data = await runAction(() => apiJson<BootstrapData>(`/api/events/${id}`, { method: 'DELETE' }))
    if (data) { applyBootstrap(data); say(t('event_deleted')) }
    return Boolean(data)
  }, [applyBootstrap, runAction, say, t])

  /* ---- Small groups ---- */
  type Ok = { ok: true } | { ok: false; error: string }
  /** Runs a group mutation; returns {ok,error} for forms and toasts `successKey` on success. */
  const groupAction = useCallback(async (url: string, method: string, body: unknown, successKey?: string): Promise<Ok> => {
    let error = ''
    const data = await runAction(
      () => apiJson<BootstrapData>(url, { method, body: body === undefined ? undefined : JSON.stringify(body) }),
      (err) => { error = err.message },
    )
    if (!data) return { ok: false, error }
    applyBootstrap(data)
    if (successKey) say(t(successKey))
    return { ok: true }
  }, [applyBootstrap, runAction, say, t])

  const saveGroup = useCallback((input: { id?: number; name?: string; description: string; leaderId?: string | null; meetingDay: number | null; meetingTime: string | null; meetingPlace: string }) => {
    const { id, ...body } = input
    return groupAction(id ? `/api/groups/${id}` : '/api/groups', id ? 'PATCH' : 'POST', body, 'group_saved')
  }, [groupAction])
  const deleteGroup = useCallback((id: number) => groupAction(`/api/groups/${id}`, 'DELETE', undefined, 'group_deleted'), [groupAction])
  const addGroupMember = useCallback((groupId: number, memberId: string) => groupAction(`/api/groups/${groupId}/members`, 'POST', { memberId }, 'group_member_added'), [groupAction])
  const removeGroupMember = useCallback((groupId: number, memberId: string) => groupAction(`/api/groups/${groupId}/members/${encodeURIComponent(memberId)}`, 'DELETE', undefined, 'group_member_removed'), [groupAction])
  const postAnnouncement = useCallback((groupId: number, text: string) => groupAction(`/api/groups/${groupId}/announcements`, 'POST', { text }, 'announcement_posted'), [groupAction])
  const deleteAnnouncement = useCallback((groupId: number, id: number) => groupAction(`/api/groups/${groupId}/announcements/${id}`, 'DELETE', undefined, 'deleted_short'), [groupAction])
  const saveMeeting = useCallback((groupId: number, input: { heldOn: string; note: string; attendeeIds: string[] }) => groupAction(`/api/groups/${groupId}/meetings`, 'POST', input, 'meeting_saved'), [groupAction])
  const deleteMeeting = useCallback((groupId: number, id: number) => groupAction(`/api/groups/${groupId}/meetings/${id}`, 'DELETE', undefined, 'deleted_short'), [groupAction])

  const toggleRsvp = useCallback(async (eventId: number) => {
    if (!requireLogin()) return
    const data = await runAction(() => apiJson<BootstrapData>(`/api/events/${eventId}/rsvp`, { method: 'POST' }))
    if (data) applyBootstrap(data)
  }, [applyBootstrap, requireLogin, runAction])

  const toggleBookmark = useCallback(async (verseIdx: number) => {
    if (!requireLogin()) return
    const res = await runAction(() =>
      apiJson<{ added: boolean; bootstrap: BootstrapData }>('/api/bookmarks', {
        method: 'POST',
        body: JSON.stringify({ verseIdx }),
      }),
    )
    if (res) {
      applyBootstrap(res.bootstrap)
      say(res.added ? t('bm_added') : t('bm_removed'))
    }
  }, [applyBootstrap, requireLogin, runAction, say, t])

  const sendMail = useCallback(async (toId: string, text: string) => {
    const data = await runAction(() =>
      apiJson<BootstrapData>('/api/mails', { method: 'POST', body: JSON.stringify({ toId, text }) }),
    )
    if (data) { applyBootstrap(data); say(t('note_sent')); return true }
    return false
  }, [applyBootstrap, runAction, say, t])

  const openMail = useCallback(async (id: number) => {
    const data = await runAction(() =>
      apiJson<BootstrapData>(`/api/mails/${id}`, { method: 'PATCH', body: JSON.stringify({ action: 'open' }) }),
    )
    if (data) applyBootstrap(data)
  }, [applyBootstrap, runAction])

  const thankMail = useCallback(async (id: number) => {
    const data = await runAction(() =>
      apiJson<BootstrapData>(`/api/mails/${id}`, { method: 'PATCH', body: JSON.stringify({ action: 'thank' }) }),
    )
    if (data) { applyBootstrap(data); say(t('thanks_sent')) }
  }, [applyBootstrap, runAction, say, t])

  const addGameScore = useCallback(async (game: 'trivia' | 'scramble' | 'guess', delta: number) => {
    const data = await runAction(() =>
      apiJson<BootstrapData>('/api/games/score', { method: 'POST', body: JSON.stringify({ game, delta }) }),
    )
    if (data) applyBootstrap(data)
  }, [applyBootstrap, runAction])

  const prayedCount = useMemo(() => prayers.filter((p) => p.prayed).length, [prayers])
  const gamesUnlocked = role !== 'guest' && role !== 'newcomer'
  const isStaff = role === 'admin' || role === 'mentor'
  const canEditMedia = role === 'team' || isStaff

  const earned = useMemo(() => ({
    founding: true,
    streak: streak >= 4,
    prayer: prayedCount >= 5,
    bread: devosRead.length >= 1,
    explorer: versesSeen >= 3,
  }), [devosRead.length, prayedCount, streak, versesSeen])

  const auth = useMemo(() => ({
    ready, loadError, reload, demoMode, meId, role, setRole, loginAs,
    loginWithPassword, registerAccount, logout, requireLogin,
    name, bio, avatar, updateProfile, changePassword, createResetLink, members, roleOf, setMemberRole,
    streak, checkedIn, checkIn, gamesUnlocked, isStaff, canEditMedia,
    activeSession, rotateAttendanceSession, adminOverview,
  }), [
    ready, loadError, reload, demoMode, meId, role, setRole, loginAs,
    loginWithPassword, registerAccount, logout, requireLogin,
    name, bio, avatar, updateProfile, changePassword, createResetLink, members, roleOf, setMemberRole,
    streak, checkedIn, checkIn, gamesUnlocked, isStaff, canEditMedia,
    activeSession, rotateAttendanceSession, adminOverview,
  ])

  const community = useMemo(() => ({
    prayers, addPrayer, togglePray, addPrayerComment, addPrayerUpdate, reportPrayer, deletePrayer,
    groups, myGroupId, saveGroup, deleteGroup, addGroupMember, removeGroupMember, postAnnouncement, deleteAnnouncement, saveMeeting, deleteMeeting,
    mails, openMail, thankMail, sendMail, sent, bookmarks, toggleBookmark,
    prayedCount, versesSeen, setVersesSeen, devosRead, setDevosRead,
    songs, saveSong, ppts, podcasts, testimonies, addMedia,
    points, addGameScore, rsvp, toggleRsvp, saveEvent, deleteEvent, earned, VERSES, DEVOTIONALS, EVENTS: events,
  }), [
    prayers, addPrayer, togglePray, addPrayerComment, addPrayerUpdate, reportPrayer, deletePrayer,
    groups, myGroupId, saveGroup, deleteGroup, addGroupMember, removeGroupMember, postAnnouncement, deleteAnnouncement, saveMeeting, deleteMeeting,
    mails, openMail, thankMail, sendMail, sent, bookmarks, toggleBookmark,
    prayedCount, versesSeen, devosRead, songs, saveSong, ppts, podcasts, testimonies, addMedia,
    points, addGameScore, rsvp, toggleRsvp, saveEvent, deleteEvent, earned, events,
  ])

  return { auth, community }
}

type Backend = ReturnType<typeof useBackendStore>
const AuthCtx = createContext<Backend['auth'] | null>(null)
const CommunityCtx = createContext<Backend['community'] | null>(null)

function BackendProvider({ children }: { children: ReactNode }) {
  const { auth, community } = useBackendStore()
  return (
    <AuthCtx.Provider value={auth}>
      <CommunityCtx.Provider value={community}>{children}</CommunityCtx.Provider>
    </AuthCtx.Provider>
  )
}

export const useAuth = () => useContext(AuthCtx)!
export const useCommunity = () => useContext(CommunityCtx)!

export function StoreProvider({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <SettingsProvider>
        <BackendProvider>{children}</BackendProvider>
      </SettingsProvider>
    </ToastProvider>
  )
}
