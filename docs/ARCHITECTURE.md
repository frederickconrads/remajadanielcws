# Architecture

## Overview

```
Browser (React 19 client components)
  └─ lib/store.tsx  ── fetch ──►  app/api/**/route.ts  ──►  lib/server/*  ──►  SQLite (data/remda.db)
        ▲                                │
        └──── full BootstrapData ◄───────┘   (every read & mutation returns the same snapshot)
```

The app is a single Next.js 16 project. There is no separate backend: route handlers under `app/api` are the API,
and `node:sqlite` (`DatabaseSync`) is the database, opened once per process and cached on `globalThis`.

## Rendering model

- Every `app/**/page.tsx` is a thin server component that renders one client component from `components/pages/`.
- `app/layout.tsx` wraps everything in `AppShell` (`components/shell.tsx`), which mounts `StoreProvider`.
- On mount the store calls `GET /api/bootstrap`. Until it resolves, `<Main>` renders a skeleton; on network failure
  it renders a retry card. Pages can therefore assume data is loaded.
- Theme (`dark` class) and language are read from `localStorage` by an inline script in `<head>` before first paint,
  then owned by `SettingsProvider`.

## Client state (`lib/store.tsx`)

Three contexts:

| Hook | Contents |
| --- | --- |
| `useSettings()` | `lang`, `setLang`, `dark`, `setDark`, `t(key)` |
| `useAuth()` | `ready`, `loadError`, `reload`, `demoMode`, current user (`meId`, `role`, `name`, `bio`, `avatar`, `streak`, `checkedIn`), login/register/logout, `requireLogin()`, `members`, `roleOf`, `setMemberRole`, attendance (`checkIn`, `activeSession`, `rotateAttendanceSession`), `adminOverview`, derived flags `isStaff`, `canEditMedia`, `gamesUnlocked` |
| `useCommunity()` | prayers (+ pray/comment/update/report/delete), mails, bookmarks, songs, media, events/RSVP, game points, reading progress (`versesSeen`, `devosRead` — localStorage only), `earned` badges |
| `useSay()` / `useToast()` | toast message |

**Bootstrap pattern.** `applyBootstrap(b)` replaces every slice of state from one server snapshot. Each action is:

```ts
const data = await runAction(() => apiJson<BootstrapData>('/api/...', { method, body }))
if (data) { applyBootstrap(data); say(t('...')) }
```

`runAction` turns thrown errors into a toast (`error` field of the JSON response). `requireLogin()` opens the login
modal for guests and returns `false`.

Trade-off: simple and always consistent, but every mutation re-queries everything. See `ROADMAP.md` for the plan
to move to per-resource endpoints when data grows.

## Server (`lib/server`)

| File | Role |
| --- | --- |
| `db.ts` | `getDb()` singleton, `initSchema` (idempotent `CREATE TABLE IF NOT EXISTS`), `seedIfEmpty` |
| `auth.ts` | session cookie `remda_session` (HMAC-signed `{sub, exp}`, 7 days, httpOnly, sameSite=lax), `getSessionMember`, role helpers, `isDemoModeEnabled` |
| `crypto.ts` | scrypt password hashing, token sign/verify (`SESSION_SECRET`, required ≥ 32 chars in production), QR token / PIN generators |
| `http.ts` | `jsonOk`, `jsonErr`, `requireAuth`, `requireStaff`, `requireMediaEditor` |
| `queries.ts` | `getBootstrapPayload(me)` — the single read model; hides staff-only fields (birthdays, QR/PIN, reports) and masks anonymous prayer authors |
| `streak.ts` | weekly attendance streak (Monday-based weeks in WIB) |

## Roles & permissions

| Role | Key | Can |
| --- | --- | --- |
| Guest | `guest` | read public content; any write opens login |
| Pendatang Baru | `newcomer` | pray, post prayers, comment, RSVP, bookmark, send notes; **games locked** |
| Remaja Daniel | `member` | + Bible games (auto-promoted from newcomer on first check-in) |
| Tim Pelayanan | `team` | + add/edit songs, add media |
| Pengurus Remda | `admin` | staff: + attendance QR/PIN, moderation, role manager, birthdays, reports |
| Kakak Remda | `mentor` | staff (same as admin today) |

Staff cannot change their own role (server-enforced). Anonymous prayers expose the real `authorId` only to the author and staff.

## Attendance flow

1. Staff opens `/attendance` → sees QR (`qr_token`) + 4-digit PIN of the active session; "rotate" deactivates it and
   creates a new one valid for 3 h.
2. Member scans the QR (mobile camera via `jsqr`) or types the PIN → `POST /api/attendance/checkin`.
3. Server checks session active & not expired, de-duplicates per session, updates the weekly streak, and promotes
   `newcomer` → `member`.

## Internationalisation

`lib/i18n.ts` holds two flat dictionaries. `t(key)` falls back to Indonesian, then to the key. Seed content
(prayers, songs, events) is Indonesian only; verses and devotionals have both languages in `lib/data.ts`.
