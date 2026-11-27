# Roadmap & known issues

Status as of 2026-11-28: feature-complete **prototype**. Runs locally with SQLite + demo mode.
Not production-ready yet — the items under "Blockers" must be done first.

## Blockers for production
1. **Production database.** `node:sqlite` writes to local disk, which is ephemeral/read-only on serverless (Vercel).
   Move to managed Postgres (e.g. Neon via Vercel Marketplace) with a migration tool (Drizzle or Prisma).
   Keep `lib/server/queries.ts` as the only read model so the swap is contained.
2. **Secrets & config.** `SESSION_SECRET` (≥ 32 chars) is required in production (enforced at request time).
   Set `ENABLE_DEMO_MODE=false` explicitly in production.
3. **Auth hardening.** Rate-limit `/api/auth/login` and `/api/auth/register`; login by display name is ambiguous
   (names aren't unique) — switch to email-only or unique usernames; add password reset; consider session revocation
   (current tokens are stateless and valid until expiry).
4. **Media uploads / photos.** Event gallery is placeholder tiles; PPT "slides" are text. Needs object storage
   (e.g. Vercel Blob) and real file/Drive embeds.

## Tech debt
- **Bootstrap-everything pattern:** every mutation returns the whole dataset. Fine for ~100 members; later split into
  per-resource GET endpoints + a client cache (SWR / TanStack Query) with optimistic updates, and paginate prayers.
- **Events use display strings** (`date_label`, manual `upcoming` flag). Add `starts_at` ISO column and derive
  upcoming/past + the home countdown from it (countdown is currently hard-coded to Sunday 09:30 WIB).
- **Game scores are client-trusted** (`delta` 1–50 per call). Move scoring server-side (server issues questions,
  validates answers) before any leaderboard.
- `prayers.time_label` column is legacy and unused.
- Reading progress (`versesSeen`, `devosRead`) is localStorage-only → badges differ per device.
- `members.streak` is incrementally maintained; a missed week only resets on the next check-in (display can be stale).
- Role `mentor` and `admin` have identical permissions; mentors can promote anyone to admin. Decide policy.
- No automated tests. Add Vitest for `lib/server/streak.ts`, chord transposition, validators; Playwright for the
  login → check-in → games-unlock flow.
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

## Feature ideas (next phases)
- **Phase 1 – Production foundation:** Postgres + migrations, deploy, auth hardening, real event dates, tests.
- **Phase 2 – Engagement:** notifications (web push / WhatsApp) for prayer replies, birthdays, service reminders;
  small groups (kelompok kecil) with their own prayer feed; real leaderboard.
- **Phase 3 – Content:** sermon uploads, event photo gallery, devotional CMS for admins, Bible API integration.
- **Phase 4 – PWA:** installable app, offline worship lyrics, QR scanning on desktop webcams.
