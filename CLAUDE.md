# Remda — Remaja Daniel community app

Fullstack Next.js app for a Christian youth community (Prayer Wall, QR attendance, worship chord library,
sermons/media, Bible & devotionals, Bible games, events, admin). UI copy is bilingual **Indonesian (default) / English**.

Read these before non-trivial work:
- `docs/ARCHITECTURE.md` — how data flows (bootstrap pattern, auth, roles)
- `docs/API.md` — every route handler, its auth rule and body
- `docs/DATABASE.md` — Postgres schema, Drizzle migrations, seed, query conventions
- `docs/DESIGN.md` — design tokens & UI components (use them, don't invent new styles)
- `docs/ROADMAP.md` — known gaps, tech debt, and the plan toward production

## Commands (pnpm)
- `pnpm dev` — dev server (port 3000). Only ONE `next dev` per project dir can run; if one is already up, don't kill it — use it.
- `pnpm typecheck` — `tsc --noEmit`
- `pnpm test:unit` — Vitest unit tests (`tests/unit`, pure logic, no DB, ~2 s)
- `pnpm test:api` — builds, then runs `tests/api` against a real `next start` on :3100 and the `remda_test`
  database (derived from `DATABASE_URL`, or `TEST_DATABASE_URL`). Refuses DB names not ending in `_test`.
  Each test file starts from a fresh seed. Needs port 3100 free.
- `pnpm build` — production build (must pass before calling work done)
- DB: `pnpm db:migrate` · `pnpm db:seed` · `pnpm db:reset` (wipes!) · `pnpm db:generate --name x` · `pnpm db:studio`
- Env lives in `.env.local` (`DATABASE_URL`, `SESSION_SECRET`) — never print it. Test writes go to a scratch DB
  (`remda_test`), never the user's `remda` DB — see `.claude/skills/remda-verify`.

## Stack
Next.js 16.4 App Router · React 19 · TypeScript strict · Tailwind CSS v4 (CSS-first `@theme` in `app/globals.css`) ·
PostgreSQL + Drizzle ORM (`pg` Pool) · lucide-react · qrcode.react + jsqr.
Deploy target: Vercel + managed Postgres (not provisioned yet; will use a friend's Vercel account).
Next.js docs matching the installed version are in `node_modules/next/dist/docs/` — read them instead of relying on memory
(e.g. route `params` is a Promise in Next 16).

## Layout
```
app/(public)/           /welcome, /login, /register — no session needed (PublicChrome)
app/(app)/              every members-only page (AppChrome: header, nav, dock, SignedInGate)
proxy.ts                route protection: signed-out → /welcome or /login?next=…; signed-in kept out of public pages
app/**/page.tsx         thin wrappers around components/pages/*
app/api/**/route.ts     route handlers (the whole backend)
components/pages/*.tsx  one client component per screen
components/shell.tsx    Providers (store+toast), AppChrome, PublicChrome, nav/dock, loading/error gate
components/ui-kit.tsx   design-system primitives (GlassButton, Card, Modal, ConfirmDialog, Pills, Field…)
lib/store.tsx           client state: Settings (lang/theme), Auth + Community contexts, all API calls
lib/server/db/          Drizzle schema.ts + getDb() client
lib/server/*            server-only: auth (session cookie, findMember), crypto, http helpers, queries (read model), streak
drizzle/                generated SQL migrations (commit them)
scripts/                db-create, db-seed (run with tsx via pnpm db:*)
lib/data.ts             shared types + static content (verses, devotionals, trivia) + seed data
lib/i18n.ts             ID/EN dictionaries
lib/format.ts           timeAgo + WIB date formatting
```

## Rules that keep this codebase consistent
1. **Every user-facing string goes through `t('key')`** and the key must exist in BOTH `id` and `en` in `lib/i18n.ts`.
2. **Mutations return the full bootstrap payload** (`getBootstrapPayload(member)`), and the client calls `applyBootstrap`.
   Keep this pattern until the planned migration in `docs/ROADMAP.md`; don't mix in ad-hoc client state.
3. **Authorization lives on the server.** Start handlers with `requireAuth()` / `requireStaff()` / `requireMediaEditor()`
   from `lib/server/http.ts`. UI checks (`isStaff`, `canEditMedia`) are only cosmetic.
4. Validate & bound every input server-side (length limits, enums, integer ranges, `https://` for links). Error messages are Indonesian.
5. Never import `lib/server/*` from client components (type-only imports are fine).
6. Schema changes go through `schema.ts` -> `pnpm db:generate` -> review the SQL -> `pnpm db:migrate` (see `docs/DATABASE.md`).
   All DB access is async; use transactions for multi-step writes and `Promise.all` for independent reads.
7. Timestamps: store ISO UTC (`created_at`), format on the client (`timeAgo`) or with `formatDateTimeWIB` on the server. The community is in WIB (UTC+7).
8. Destructive UI actions (delete/moderate/reset) go through `ConfirmDialog`.
9. Reuse `ui-kit` components and the tokens in `globals.css` (`canvas`, `surface`, `ink`, `line`, `muted`, `tangerine`, `cobalt`, `mint`, `amber`). Check both light and dark mode, and mobile (dock) + desktop (top nav).
10. Done = `pnpm typecheck`, `pnpm test:unit` and `pnpm test:api` pass. New logic gets a unit test in `tests/unit`;
    new/changed endpoints get coverage in `tests/api` (happy path, validation, and the role that must be refused).
    CI (`.github/workflows/ci.yml`) runs the same on every push/PR.

## Auth model
- Only `/welcome`, `/login`, `/register` are public (`PUBLIC_PATHS` in `lib/routes.ts`). New pages go in `app/(app)/`.
- `proxy.ts` does the optimistic check (cookie signature + expiry). Route handlers still MUST call `require*()`.
- `/api/bootstrap` returns an empty payload to guests — never add community data to the guest payload.
- Group-only prayers (`prayers.group_id`) must stay invisible outside the group: any new prayer read path filters
  like `getBootstrapPayload`, any new prayer action uses `findVisiblePrayer()` (404 when hidden).
- Redirect targets from `?next=` go through `safeNextPath()` (open-redirect guard).
- Client: `requireLogin()` / a 401 from any API → full navigation to `/login?next=<current>`; login/logout do full navigations.
- Login is email-only. Auth endpoints are rate-limited via `lib/server/rate-limit.ts` (`LIMITS`); add a limit to any
  new endpoint that accepts credentials or creates accounts. Anything that changes a password must bump
  `members.session_version`.

## Roles
`guest` → `newcomer` (after register) → `member` (auto-promoted on first attendance check-in) · `team` (can edit songs/media) ·
`admin` / `mentor` = staff (attendance QR, moderation, role manager, birthdays). Details in `docs/ARCHITECTURE.md`.

## Demo mode
On when `NODE_ENV !== 'production'` (override with `ENABLE_DEMO_MODE`). Enables the header role switcher (it mutates the
seeded `me` account), simulated QR scan, and quick-fill demo logins. All demo accounts use password `remda123`.
