# API reference

All endpoints live under `app/api`, accept/return JSON, and authenticate with the `remda_session` cookie.
Errors are `{ "error": "<pesan Bahasa Indonesia>" }` with an HTTP status.
Unless noted, a successful response body is the full **BootstrapData** snapshot (see `lib/store.tsx`).

Auth column: **public** · **user** (`requireAuth`) · **staff** (`requireStaff`: admin, mentor) ·
**editor** (`requireMediaEditor`: team, admin, mentor) · **demo** (only when demo mode is on).

## Session & auth

| Method | Path | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| GET | `/api/bootstrap` | public | — | Snapshot for the signed-in member. Guests get an **empty** payload (`me: null`, empty lists) — community data is members-only. |
| POST | `/api/auth/login` | public | `{ email, password }` | Email only (case-insensitive; legacy `identifier` accepted if it is an email). Same 401 for unknown email and wrong password (constant-time). **429** + `Retry-After` after 5 failures per email or 30 per IP in 15 min. |
| POST | `/api/auth/register` | public | `{ name, email, password, bday? }` | name 2–60, password 6–200, `bday` = `MM-DD`. Creates a `newcomer`. 409 if email exists. **429** after 5 accounts per IP per hour. → 201 |
| GET | `/api/auth/reset-password?token=` | public | — | `{ valid, name? }` — lets the reset page greet the member or show "link expired". |
| POST | `/api/auth/reset-password` | public | `{ token, password }` | Sets the new password, bumps `session_version` (signs out every device), consumes the link, clears this browser's cookie. 400 for invalid/used/expired links. 429 after 10 tries per IP / 15 min. |
| POST | `/api/auth/logout` | public | — | Clears cookie, returns guest snapshot. |
| POST | `/api/auth/demo-role` | demo | `{ role }` | Switches the seeded `me` account to `role` (`guest` = logout). Resetting to `newcomer` removes the current check-in. 403 when demo mode is off. |

## Profile

| Method | Path | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| PATCH | `/api/profile` | user | `{ name?, bio?, avatar? }` | name 1–60, bio ≤ 300, avatar 0–11. |
| POST | `/api/profile/password` | user | `{ current, next }` | Requires the current password; signs out other devices, re-issues this one's cookie. 429 after 5 wrong attempts / 15 min. → `{ ok }` |
| POST | `/api/bookmarks` | user | `{ verseIdx }` | Toggles. Index must be within `VERSES`. → `{ added, bootstrap }` |

## Attendance

| Method | Path | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| POST | `/api/attendance/checkin` | user | `{ qrToken? , pin?, simulate? }` | One of: matching QR token, matching PIN, or `simulate` (demo only). 404 no session · 410 expired · 409 already checked in this session. → `{ promoted, bootstrap }` |
| POST | `/api/attendance/session` | staff | `{ title?, hoursValid? }` | Deactivates the current session, creates a new one (default 3 h, max 24). → 201 |

## Prayer wall

| Method | Path | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| POST | `/api/prayers` | user | `{ text, cat, anon, scope? }` | text ≤ 1000; `cat` ∈ school/family/health/personal. `scope: 'group'` posts to **your own** small group (taken from the session; 400 if you have none). → 201 |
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
| POST | `/api/events/:id/rsvp` | user | — | Toggles RSVP. Adding is rejected (400) for past events. |
| POST | `/api/events` | staff | `{ title, place, desc?, startsAt, endsAt? }` | Create. Times are ISO strings (the form converts its WIB inputs). title ≤ 120, place ≤ 160, desc ≤ 2000, end after start, ≤ 31 days. Validation: `lib/server/event-input.ts`. → 201 |
| PATCH | `/api/events/:id` | staff | same as POST | Replace details; RSVPs are kept. 404 if missing. |
| DELETE | `/api/events/:id` | staff | — | Delete event + its RSVPs (cascade). 404 if missing. |
| POST | `/api/games/score` | user (not newcomer) | `{ game, delta }` | `game` ∈ trivia/scramble/guess, `delta` integer 1–50. ⚠ client-trusted, see ROADMAP. |

Pray / comment / report on a group-only prayer return **404** for anyone who can't see it (not in that group, not staff).

## Small groups (kelompok kecil)
"leader" = the group's `leader_id`; "manager" = staff or that leader. All return BootstrapData.

| Method | Path | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| POST | `/api/groups` | staff | `{ name, description?, meetingDay?, meetingTime?, meetingPlace?, leaderId? }` | Create. The leader is moved into the group. Validation: `lib/server/group-input.ts`. → 201 |
| PATCH | `/api/groups/:id` | manager | same | Staff: everything incl. `name` and `leaderId` (null = none). Leader: description and meeting day/time/place only (name ignored). |
| DELETE | `/api/groups/:id` | staff | — | Members become group-less; announcements, meetings and group-only prayers are deleted. |
| POST | `/api/groups/:id/members` | manager | `{ memberId }` | Staff may move anyone (a moved leader stops leading their old group); a leader may only add members without a group (400 otherwise). 409 if already in. → 201 |
| DELETE | `/api/groups/:id/members/:memberId` | manager | — | 400 for the group's leader (change the leader first). |
| POST | `/api/groups/:id/announcements` | manager | `{ text }` | ≤ 1000 chars. → 201 |
| DELETE | `/api/groups/:id/announcements/:aid` | manager | — | |
| POST | `/api/groups/:id/meetings` | manager | `{ heldOn: 'YYYY-MM-DD', note?, attendeeIds }` | Attendees must be current members; date not after today (WIB). Same date again replaces that record (200), else 201. |
| DELETE | `/api/groups/:id/meetings/:mid` | manager | — | |

## Content management

| Method | Path | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| POST | `/api/songs` | editor | `{ id?, title, artist?, type, key?, lyrics }` | With `id` → update, else create. Lyrics use inline chords `[G]text`. |
| POST | `/api/media` | editor | `{ kind, title, url }` | `kind` `ppt` (url optional, must be `https://`) or `pod`/`vid` (YouTube URL or 11-char id). → 201 |
| PATCH | `/api/admin/members/:id/role` | staff | `{ role }` | Not `guest`; cannot target yourself. |
| POST | `/api/admin/members/:id/password-reset` | staff | — | Creates a one-time reset link valid 24 h (older unused links for that member are deleted). → 201 `{ url, expiresAt, name }`. Not for yourself (use Profile). The raw token is only in this response; the DB stores its SHA-256. |

## Adding an endpoint (checklist)
1. `app/api/<resource>/route.ts`, start with the right `require*` guard.
2. Parse body with `await req.json().catch(() => ({}))`, validate types/lengths/enums, `jsonErr(msg, status)`.
3. `params` is a `Promise` in Next 16: `const id = parseId((await params).id)` for numeric ids.
4. Use Drizzle (`getDb()`, `schema as s`), never string-concatenated SQL. Multi-step writes go in `getDb().transaction()`.
5. Return `jsonOk(await getBootstrapPayload(member))` (use `await findMember(id)` if you changed the member).
6. Add the client action in `lib/store.tsx`, i18n keys in both languages, and a row in this file.
