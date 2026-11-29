# Roadmap & known issues

Status as of 2026-11-28: feature-complete **prototype** on PostgreSQL + Drizzle (local). Deploy target: Vercel.
Not production-ready yet — the items under "Blockers" must be done first.

## Blockers for production
1. **Provision production Postgres** (planned: Neon via Vercel Marketplace on the deploy account), set `DATABASE_URL`
   (+ `DATABASE_URL_POOLED` if provided), run `pnpm db:migrate` against it, seed only if wanted. Decide how
   migrations run on deploy (manual step vs. build hook). The code migration from SQLite is done.
2. **Secrets & config.** `SESSION_SECRET` (≥ 32 chars) is required in production (enforced at request time).
   Set `ENABLE_DEMO_MODE=false` explicitly in production.
3. **Auth hardening** — done: pages, route protection, email-only login, rate limits, staff-issued reset links,
   change password, session revocation. Remaining: self-service "forgot password" by email (needs an email
   provider), optional email verification. Rate-limit `/api/auth/login` and `/api/auth/register`; login by display name is ambiguous
   (names aren't unique) — switch to email-only or unique usernames; add password reset; consider session revocation
   (current tokens are stateless and valid until expiry).
4. **Media uploads / photos.** Event gallery is placeholder tiles; PPT "slides" are text. Needs object storage
   (e.g. Vercel Blob) and real file/Drive embeds.

## Tech debt
- **Bootstrap-everything pattern:** every mutation returns the whole dataset. Fine for ~100 members; later split into
  per-resource GET endpoints + a client cache (SWR / TanStack Query) with optimistic updates, and paginate prayers.
- The weekly Sunday 09:30 service is a hard-coded rule (`nextSundayServiceMs`); make the schedule configurable.
- **Game scores are client-trusted** (`delta` 1–50 per call). Move scoring server-side (server issues questions,
  validates answers) before any leaderboard.
- Reading progress (`versesSeen`, `devosRead`) is localStorage-only → badges differ per device.
- `members.streak` is incrementally maintained; a missed week only resets on the next check-in (display can be stale).
- Role `mentor` and `admin` have identical permissions; mentors can promote anyone to admin. Decide policy.
- Automated tests cover logic and the API (Vitest); there are no browser/UI tests yet. Next: a few Playwright
  smoke tests (login form, check-in UI, admin reset-link modal) and visual checks in dark mode.
- No ESLint/Prettier config.
- All pages are client components rendered after bootstrap → no SEO/SSR content. Public pages (About, Events)
  could become server components later.
- `components/ui/button.tsx` (shadcn) is unused.

## Fixed in the 2026-11-28 pass
- Fake identity flash ("Shalom, Erick" / newcomer badge) before bootstrap → store starts empty, shell shows skeleton/error.
- Dark-mode flash on load (pre-paint script + effect ordering).
- Guests had no Sign-in button in demo mode.
- Prayer times frozen at "Baru saja" forever → ISO `created_at` + relative time (ID/EN).
- Streak counted every check-in (rotating QR in the same week inflated it; demo reset never undid it) → weekly streak in WIB.
- Server timestamps formatted in the server's timezone → explicit `Asia/Jakarta`.
- Delete/moderate had no confirmation; owners saw "Moderasi" on their own post → `ConfirmDialog`, contextual label.
- Repeat reports, notes to self, out-of-range bookmark index, staff changing their own role, non-https PPT links → rejected server-side.
- Possible crashes: home with no songs, profile with stale bookmark index.
- Staff couldn't create a session when none existed; expired QR wasn't indicated.
- Drive link in PPT slides wasn't clickable; YouTube links weren't validated client-side.
- `SESSION_SECRET` silently fell back to a public default in production.

## Done: SQLite to PostgreSQL (2026-11-28)
- Drizzle schema + first migration (`drizzle/0000_init.sql`), `pnpm db:*` scripts, explicit seed script.
- All route handlers async; check-in, registration, session rotation, demo reset and prayer updates are transactional.
- DB-level uniqueness for emails (case-insensitive), check-ins and reports; RSVP to past events rejected.
- Legacy `prayers.time_label` dropped; PPT slides stored as `text[]`.

## Done: real event dates (2026-11-28)
- `events.starts_at` / `ends_at` (timestamptz) replace `date_label`, `time_label`, `upcoming`; existing rows backfilled.
- Status (upcoming / ongoing / past) derived from dates on client and server; RSVP blocked after the event ends.
- Dates/times formatted per language in WIB; multi-day ranges ("2–4 Jan 2027"); "Add to Calendar" (Google) link.
- Home countdown targets the soonest of the next event and the weekly Sunday service.

## Done: public site + route protection (2026-11-28)
- Public `/welcome` landing, full-page `/login` and `/register` (replaced the login modal).
- `proxy.ts` protects every app page; `/api/bootstrap` no longer leaks community data to guests.
- Safe `?next=` redirects after login; expired/forged cookies are cleared; 401s bounce to login.

## Done: auth hardening (2026-11-28)
- Email-only login with constant-time failure path; Postgres-backed rate limits with `Retry-After`.
- `session_version` revocation; change password in Profile (signs out other devices).
- Staff-issued one-time reset links (24 h, hashed) + public `/reset-password` page; "Lupa password?" help on login.

## Done: automated tests + CI (2026-11-28)
- Vitest `unit` project (49 tests) and `api` project (35 tests against `next start` + `remda_test`, re-seeded per file).
- GitHub Actions: typecheck, unit, build + API tests with a Postgres 18 service.
- Chord logic extracted to `lib/chords.ts`; seed logic to `scripts/seed.ts` (shared by CLI and tests).

## Done: staff event management (2026-11-28)
- Create/edit/delete events from the Events page (staff only), WIB date-time inputs, optional end time.
- Delete is confirmed inline inside the form (no stacked modals); RSVPs cascade.
- Modal no longer releases scroll lock / steals focus when another dialog is still open.

## Done: small groups / kelompok kecil (2026-11-28)
- One group per member; staff create/delete groups, pick leaders and move members; leaders manage their own group.
- Group page (`/group`, staff: `/group/:id`): schedule, members, announcements, group-only prayers, meeting attendance.
- Prayer Wall: "Share with: All of Remda / My group" + group badge; outsiders get 404 on group prayers.
- Admin dashboard "Small Groups" card; 18 unit + 12 API tests.
- Ideas next: group attendance stats over time, leader notifications, member self-join requests.

## Feature ideas (next phases)
- **Phase 1 – Production foundation:** ~~Postgres + migrations~~, ~~real event dates~~, ~~event management UI~~, ~~auth hardening~~, ~~tests + CI~~ (done); remaining: deploy.
- **Phase 2 – Engagement:** ~~small groups (kelompok kecil)~~ (done); notifications (web push / WhatsApp) for prayer
  replies, birthdays, service reminders, group announcements; real leaderboard.
- **Phase 3 – Content:** sermon uploads, event photo gallery, devotional CMS for admins, Bible API integration.
- **Phase 4 – PWA:** installable app, offline worship lyrics, QR scanning on desktop webcams.
