# Architecture

## Overview

```
Browser (React 19 client components)
  └─ lib/store.tsx  ── fetch ──►  app/api/**/route.ts  ──►  lib/server/*  ──►  PostgreSQL (Drizzle ORM)
        ▲                                │
        └──── full BootstrapData ◄───────┘   (every read & mutation returns the same snapshot)
```

The app is a single Next.js 16 project. There is no separate backend: route handlers under `app/api` are the API,
Data lives in PostgreSQL, accessed through Drizzle ORM over a `pg` Pool created lazily by `getDb()` and cached on
`globalThis` (see `docs/DATABASE.md`).

## Public site vs. app
| Area | Routes | Layout | Access |
| --- | --- | --- | --- |
| Public | `/welcome`, `/login`, `/register` (`app/(public)`) | `PublicChrome` (logo, sign-in, lang/theme, footer) | Anyone; signed-in users are redirected into the app |
| App | everything else (`app/(app)`) | `AppChrome` (header, top nav, dock, `SignedInGate`) | Members only |

Request flow for a page:
1. `proxy.ts` reads `remda_session`, verifies signature + expiry (no DB). Signed out → `/` goes to `/welcome`,
   other app pages to `/login?next=<path>` (invalid cookies are deleted). Signed in on a public page → app.
2. The page renders; the store calls `/api/bootstrap`. If the cookie was valid but the member no longer exists,
   bootstrap returns a guest and `SignedInGate` sends the browser to `/login`.
3. Every API route re-checks the session (`requireAuth`/`requireStaff`/…) — proxy is only a convenience layer.

Login, register, logout and demo role switches use full-page navigations (`window.location`) so the proxy runs
again and the store re-bootstraps with the new session. A 401 from any API call also redirects to `/login?next=…`.

## Rendering model

- Every `app/**/page.tsx` is a thin server component that renders one client component from `components/pages/`.
- `app/layout.tsx` wraps everything in `Providers` (store + toast). `app/(app)/layout.tsx` adds `AppChrome`,
  `app/(public)/layout.tsx` adds `PublicChrome`.
- On mount the store calls `GET /api/bootstrap`. In the app area, until it resolves `SignedInGate` renders a
  skeleton; on network failure a retry card. App pages can therefore assume data is loaded and a member is signed in.
- Theme (`dark` class) and language are read from `localStorage` by an inline script in `<head>` before first paint,
  then owned by `SettingsProvider`.

## Client state (`lib/store.tsx`)

Three contexts:

| Hook | Contents |
| --- | --- |
| `useSettings()` | `lang`, `setLang`, `dark`, `setDark`, `t(key)` |
| `useAuth()` | `ready`, `loadError`, `reload`, `demoMode`, current user (`meId`, `role`, `name`, `bio`, `avatar`, `streak`, `checkedIn`), `loginWithPassword`/`registerAccount` (return `{ok, error}` and navigate on success), `logout`, `loginAs` (demo), `requireLogin()`, `members`, `roleOf`, `setMemberRole`, attendance (`checkIn`, `activeSession`, `rotateAttendanceSession`), `adminOverview`, derived flags `isStaff`, `canEditMedia`, `gamesUnlocked` |
| `useCommunity()` | prayers (+ pray/comment/update/report/delete), mails, bookmarks, songs, media, events/RSVP, game points, reading progress (`versesSeen`, `devosRead` — localStorage only), `earned` badges |
| `useSay()` / `useToast()` | toast message |

**Bootstrap pattern.** `applyBootstrap(b)` replaces every slice of state from one server snapshot. Each action is:

```ts
const data = await runAction(() => apiJson<BootstrapData>('/api/...', { method, body }))
if (data) { applyBootstrap(data); say(t('...')) }
```

`runAction` turns thrown errors into a toast (`error` field of the JSON response); a 401 redirects to
`/login?next=<current page>`. `requireLogin()` does the same for guests and returns `false`.

Trade-off: simple and always consistent, but every mutation re-queries everything. See `ROADMAP.md` for the plan
to move to per-resource endpoints when data grows.

## Server (`lib/server`)

| File | Role |
| --- | --- |
| `db/schema.ts` | Drizzle table definitions (source of truth for the schema) |
| `db/index.ts` | `getDb()` (lazy pg Pool + Drizzle), `Db` / `Tx` types |
| `auth.ts` | session cookie `remda_session` (HMAC-signed `{sub, exp}`, 7 days, httpOnly, sameSite=lax), `getSessionMember`, `findMember`, role helpers, `isDemoModeEnabled` |
| `crypto.ts` | scrypt password hashing, token sign/verify (`SESSION_SECRET`, required ≥ 32 chars in production), QR token / PIN generators |
| `http.ts` | `jsonOk`, `jsonErr`, `requireAuth`, `requireStaff`, `requireMediaEditor`, `parseId`, `isUniqueViolation` |
| `queries.ts` | `async getBootstrapPayload(me)` — the single read model (~16 queries in parallel); hides staff-only fields (birthdays, QR/PIN, reports) and masks anonymous prayer authors |
| `streak.ts` | weekly attendance streak (Monday-based weeks in WIB) |

## Sessions, passwords & rate limits
- Session cookie payload `{ sub, exp, v }`; `v` must equal `members.session_version` (checked in `getSessionMember`).
  Password change/reset bumps the version → every older token is rejected (other devices signed out).
  `proxy.ts` can't see the DB, so a revoked-but-unexpired cookie passes the proxy; bootstrap then returns a guest
  and `SignedInGate` redirects to `/login`.
- Passwords: scrypt (`salt:hash`). Unknown emails are verified against a dummy hash so timing doesn't reveal accounts.
- Password reset (no email service yet): staff create a one-time link in Admin → Role manager → "Reset password",
  send it privately; `/reset-password?token=…` sets a new password. Tokens are stored hashed, expire in 24 h.
- Rate limits live in Postgres (`auth_attempts`) so they hold across serverless instances: login (5 failures per
  email, 30 per IP / 15 min), register (5 per IP / hour), reset submit (10 per IP / 15 min), password change
  (5 wrong per member / 15 min). IP-based limits are skipped when no client IP header is present (self-hosting
  without a proxy) so visitors don't share one bucket.

## Roles & permissions

| Role | Key | Can |
| --- | --- | --- |
| Guest | `guest` | public pages only (`/welcome`, `/login`, `/register`); `/api/bootstrap` returns no community data |
| Pendatang Baru | `newcomer` | pray, post prayers, comment, RSVP, bookmark, send notes; **games locked** |
| Remaja Daniel | `member` | + Bible games (auto-promoted from newcomer on first check-in) |
| Tim Pelayanan | `team` | + add/edit songs, add media |
| Pengurus Remda | `admin` | staff: + attendance QR/PIN, moderation, role manager, birthdays, reports |
| Kakak Remda | `mentor` | staff (same as admin today) |

**Small group leader** is not a role but a relation (`small_groups.leader_id`): any member can lead one group and
then manages it (details, members without a group, announcements, meetings) — see `getGroupAccess()` in
`lib/server/groups.ts`. Group-only prayers are visible to the group, their author and staff; `canSeePrayer()` guards
pray/comment/report, and `getBootstrapPayload` filters them out for everyone else.

Staff cannot change their own role (server-enforced). Anonymous prayers expose the real `authorId` only to the author and staff.

## Attendance flow

1. Staff opens `/attendance` → sees QR (`qr_token`) + 4-digit PIN of the active session; "rotate" deactivates it and
   creates a new one valid for 3 h.
2. Member scans the QR (mobile camera via `jsqr`) or types the PIN → `POST /api/attendance/checkin`.
3. Server checks session active & not expired, then in one transaction inserts the log (unique per session, so a
   repeat returns 409), updates the weekly streak, and promotes `newcomer` → `member`.

## Time & dates
The community runs on WIB (UTC+7). The DB stores `timestamptz`; the API returns ISO UTC strings; all display
formatting goes through `lib/format.ts` (`timeAgo`, `formatEventDate`, `formatEventTime`, `formatDateTimeWIB`) with
`timeZone: 'Asia/Jakarta'`, so output is the same regardless of the server's or viewer's timezone.
Time-derived UI uses `useNow()` from `lib/hooks.ts` so it updates while a page stays open.

## Internationalisation

`lib/i18n.ts` holds two flat dictionaries. `t(key)` falls back to Indonesian, then to the key. Seed content
(prayers, songs, events) is Indonesian only; verses and devotionals have both languages in `lib/data.ts`.
