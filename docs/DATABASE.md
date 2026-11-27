# Database

SQLite via Node's built-in `node:sqlite` (`DatabaseSync`, synchronous). File: `data/remda.db`
(override with `REMDA_DB_PATH`). WAL mode, foreign keys ON. Schema & seed live in `lib/server/db.ts`.

> ⚠ SQLite on local disk does **not** persist on serverless hosts (Vercel). See `ROADMAP.md` → "Production database".

## Tables

| Table | Key columns | Notes |
| --- | --- | --- |
| `members` | `id` TEXT PK, `name`, `email` UNIQUE, `password_hash` (`salt:scrypt64`), `role`, `avatar` 0–11, `bday` `MM-DD`, `bio`, `streak` (weeks), `created_at` | Seeded ids: `me`, `m2`…`m12`; registered users get `u_<hex>`. |
| `attendance_sessions` | `id`, `title`, `qr_token` (`REMDA-XXXXXXXX`), `pin` (4 digits), `expires_at`, `created_by`, `active` | Only one `active = 1` at a time. |
| `attendance_logs` | `session_id` → sessions, `member_id` → members, `checked_in_at` | `UNIQUE(session_id, member_id)`. |
| `prayers` | `id`, `author_id`, `anon`, `cat`, `text`, `time_label` (legacy, unused — write `''`), `base_prays` (seed offset), `answered`, `created_at` | Displayed count = `base_prays` + rows in `prayer_prays`. |
| `prayer_prays` | PK(`prayer_id`, `member_id`) | "I'm praying" toggle. |
| `prayer_comments` | `prayer_id`, `author_id`, `author_name` (denormalised), `text`, `created_at` | |
| `prayer_updates` | `prayer_id`, `at_label` (WIB display string), `text` | |
| `prayer_reports` | `prayer_id`, `reporter_id`, `reason`, `created_at` | One per reporter per prayer (enforced in the route). |
| `songs` | `id`, `title`, `artist`, `type` praise/worship, `key_sig`, `lyrics` | Chords inline: `[G]Kau setia di [D]sepanjang hari`. |
| `media_items` | `id`, `kind` ppt/pod/vid, `title`, `by_name`, `date_label`, `yt` (YouTube id), `slides_json` | PPT slides are a JSON string array; a slide that is an `https://` URL is shown as a Drive link. |
| `events` | `id`, `title`, `date_label`, `time_label`, `place`, `upcoming`, `desc`, `base_going` | Dates are display strings + a manual `upcoming` flag (tech debt). |
| `event_rsvps` | PK(`event_id`, `member_id`) | |
| `mails` | `from_id`, `from_name`, `to_id` → members, `text`, `opened`, `thanked`, `created_at` | Private prayer notes. |
| `game_scores` | `member_id` PK, `trivia`, `scramble`, `guess` | Cumulative points. |
| `bookmarks` | PK(`member_id`, `verse_idx`) | Index into `VERSES` in `lib/data.ts`. |

All child tables use `ON DELETE CASCADE`.

## Seeding
`seedIfEmpty` runs when `members` is empty: 12 members (password `remda123`, email `<name>@remda.local`,
e.g. `erick@remda.local`, `kevin@remda.local` (team), `kak.yosia@remda.local` (admin), `kak.debora@remda.local` (mentor)),
an active attendance session valid 7 days (PIN `2026`), prayers, songs, media, events and mails from `lib/data.ts`.

To re-seed: stop the server, delete `data/remda.db`, `data/remda.db-wal`, `data/remda.db-shm`.

## Changing the schema (until a migration tool is adopted)
- Additive only: new tables with `CREATE TABLE IF NOT EXISTS`; new columns via a guarded `ALTER TABLE`:
  ```ts
  const cols = db.prepare('PRAGMA table_info(events)').all() as { name: string }[]
  if (!cols.some((c) => c.name === 'starts_at')) db.exec("ALTER TABLE events ADD COLUMN starts_at TEXT NOT NULL DEFAULT ''")
  ```
- Never drop/rename columns in place — existing dev databases must keep booting.
- Update the seed, `queries.ts` (read model), the shared types in `lib/data.ts`, and this document.
