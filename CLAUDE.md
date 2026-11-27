# Remda — Remaja Daniel community app

Fullstack Next.js app for a Christian youth community (Prayer Wall, QR attendance, worship chord library,
sermons/media, Bible & devotionals, Bible games, events, admin). UI copy is bilingual **Indonesian (default) / English**.

Read these before non-trivial work:
- `docs/ARCHITECTURE.md` — how data flows (bootstrap pattern, auth, roles)
- `docs/API.md` — every route handler, its auth rule and body
- `docs/DATABASE.md` — SQLite schema + seed + migration rules
- `docs/DESIGN.md` — design tokens & UI components (use them, don't invent new styles)
- `docs/ROADMAP.md` — known gaps, tech debt, and the plan toward production

## Commands (pnpm)
- `pnpm dev` — dev server (port 3000). Only ONE `next dev` per project dir can run; if one is already up, don't kill it — use it.
- `pnpm typecheck` — `tsc --noEmit`
- `pnpm build` — production build (must pass before calling work done)
- Reset local data: stop the server, delete `data/remda.db*`, restart (auto re-seeds).
- Test against a throwaway DB: `REMDA_DB_PATH=<tmp>/test.db` (+ `SESSION_SECRET`, `ENABLE_DEMO_MODE=true` for `next start`).

## Stack
Next.js 16.4 App Router · React 19 · TypeScript strict · Tailwind CSS v4 (CSS-first `@theme` in `app/globals.css`) ·
`node:sqlite` (Node ≥ 22.5) · lucide-react · qrcode.react + jsqr.
Next.js docs matching the installed version are in `node_modules/next/dist/docs/` — read them instead of relying on memory
(e.g. route `params` is a Promise in Next 16).

## Layout
```
app/                    routes; page.tsx files are thin wrappers around components/pages/*
app/api/**/route.ts     route handlers (the whole backend)
components/pages/*.tsx  one client component per screen
components/shell.tsx    header, top nav, mobile dock, login modal, toast, loading gate
components/ui-kit.tsx   design-system primitives (GlassButton, Card, Modal, ConfirmDialog, Pills, Field…)
lib/store.tsx           client state: Settings (lang/theme), Auth + Community contexts, all API calls
lib/server/*            server-only: db (schema+seed), auth (session cookie), crypto, http helpers, queries, streak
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
6. Schema changes: additive and idempotent in `initSchema` (see `docs/DATABASE.md`) — existing dev DBs must keep working.
7. Timestamps: store ISO UTC (`created_at`), format on the client (`timeAgo`) or with `formatDateTimeWIB` on the server. The community is in WIB (UTC+7).
8. Destructive UI actions (delete/moderate/reset) go through `ConfirmDialog`.
9. Reuse `ui-kit` components and the tokens in `globals.css` (`canvas`, `surface`, `ink`, `line`, `muted`, `tangerine`, `cobalt`, `mint`, `amber`). Check both light and dark mode, and mobile (dock) + desktop (top nav).
10. Done = `pnpm typecheck` + `pnpm build` pass, and the changed flow was exercised (see `.claude/skills/remda-verify`).

## Roles
`guest` → `newcomer` (after register) → `member` (auto-promoted on first attendance check-in) · `team` (can edit songs/media) ·
`admin` / `mentor` = staff (attendance QR, moderation, role manager, birthdays). Details in `docs/ARCHITECTURE.md`.

## Demo mode
On when `NODE_ENV !== 'production'` (override with `ENABLE_DEMO_MODE`). Enables the header role switcher (it mutates the
seeded `me` account), simulated QR scan, and quick-fill demo logins. All demo accounts use password `remda123`.
