# API reference

All endpoints live under `app/api`, accept/return JSON, and authenticate with the `remda_session` cookie.
Errors are `{ "error": "<pesan Bahasa Indonesia>" }` with an HTTP status.
Unless noted, a successful response body is the full **BootstrapData** snapshot (see `lib/store.tsx`).

Auth column: **public** · **user** (`requireAuth`) · **staff** (`requireStaff`: admin, mentor) ·
**editor** (`requireMediaEditor`: team, admin, mentor) · **demo** (only when demo mode is on).

## Session & auth

| Method | Path | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| GET | `/api/bootstrap` | public | — | Snapshot for the current viewer (guest if no cookie). |
| POST | `/api/auth/login` | public | `{ identifier, password }` | `identifier` = email or display name (case-insensitive). 401 on mismatch. |
| POST | `/api/auth/register` | public | `{ name, email, password, bday? }` | name ≥ 2, password ≥ 6, `bday` = `MM-DD`. Creates a `newcomer`. 409 if email exists. → 201 |
| POST | `/api/auth/logout` | public | — | Clears cookie, returns guest snapshot. |
| POST | `/api/auth/demo-role` | demo | `{ role }` | Switches the seeded `me` account to `role` (`guest` = logout). Resetting to `newcomer` removes the current check-in. 403 when demo mode is off. |

## Profile

| Method | Path | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| PATCH | `/api/profile` | user | `{ name?, bio?, avatar? }` | name 1–60, bio ≤ 300, avatar 0–11. |
| POST | `/api/bookmarks` | user | `{ verseIdx }` | Toggles. Index must be within `VERSES`. → `{ added, bootstrap }` |

## Attendance

| Method | Path | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| POST | `/api/attendance/checkin` | user | `{ qrToken? , pin?, simulate? }` | One of: matching QR token, matching PIN, or `simulate` (demo only). 404 no session · 410 expired · 409 already checked in this session. → `{ promoted, bootstrap }` |
| POST | `/api/attendance/session` | staff | `{ title?, hoursValid? }` | Deactivates the current session, creates a new one (default 3 h, max 24). → 201 |

## Prayer wall

| Method | Path | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| POST | `/api/prayers` | user | `{ text, cat, anon }` | text ≤ 1000; `cat` ∈ school/family/health/personal. → 201 |
| DELETE | `/api/prayers/:id` | user | — | Author or staff. Cascades comments/updates/prays/reports. |
| POST | `/api/prayers/:id/pray` | user | — | Toggles "I'm praying". |
| POST | `/api/prayers/:id/comment` | user | `{ text }` | ≤ 500. → 201 |
| POST | `/api/prayers/:id/update` | user | `{ text, answered? }` | Author only. `answered: true` marks the prayer answered. |
| POST | `/api/prayers/:id/report` | user | `{ reason? }` | One report per user per prayer (409 on repeat). → 201 |

## Community

| Method | Path | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| POST | `/api/mails` | user | `{ toId, text }` | Private prayer note, ≤ 500, not to self. → 201 |
| PATCH | `/api/mails/:id` | user | `{ action: 'open' \| 'thank' }` | Recipient only. |
| POST | `/api/events/:id/rsvp` | user | — | Toggles RSVP. |
| POST | `/api/games/score` | user (not newcomer) | `{ game, delta }` | `game` ∈ trivia/scramble/guess, `delta` integer 1–50. ⚠ client-trusted, see ROADMAP. |

## Content management

| Method | Path | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| POST | `/api/songs` | editor | `{ id?, title, artist?, type, key?, lyrics }` | With `id` → update, else create. Lyrics use inline chords `[G]text`. |
| POST | `/api/media` | editor | `{ kind, title, url }` | `kind` `ppt` (url optional, must be `https://`) or `pod`/`vid` (YouTube URL or 11-char id). → 201 |
| PATCH | `/api/admin/members/:id/role` | staff | `{ role }` | Not `guest`; cannot target yourself. |

## Adding an endpoint (checklist)
1. `app/api/<resource>/route.ts`, start with the right `require*` guard.
2. Parse body with `await req.json().catch(() => ({}))`, validate types/lengths/enums, `jsonErr(msg, status)`.
3. `params` is a `Promise` in Next 16: `const { id } = await params`.
4. Write via prepared statements only (never string-concatenate SQL). Wrap multi-statement writes in `BEGIN/COMMIT`.
5. Return `jsonOk(getBootstrapPayload(member))` (re-read the member if you changed it).
6. Add the client action in `lib/store.tsx`, i18n keys in both languages, and a row in this file.
