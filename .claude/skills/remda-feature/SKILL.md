---
name: remda-feature
description: End-to-end recipe for adding or changing a feature in the Remda app (schema → server read model → route handler → client store → page UI → i18n → docs). Use whenever a task touches both the API and the UI, adds a table/column, or adds a new page.
---

# Adding a feature to Remda

Read `CLAUDE.md` first. Work through these layers in order; skip the ones the change doesn't touch.

## 1. Data (`lib/server/db.ts`, `lib/data.ts`)
- New table: `CREATE TABLE IF NOT EXISTS …` inside `initSchema`, with FKs `ON DELETE CASCADE` to `members`/parents.
- New column: guarded `ALTER TABLE` (pattern in `docs/DATABASE.md`). Never drop/rename.
- Timestamps: ISO UTC `created_at TEXT NOT NULL`.
- Add/extend the shared type in `lib/data.ts`; add seed rows in `seedIfEmpty` if the feature needs demo content.

## 2. Read model (`lib/server/queries.ts`)
- Add the slice to `getBootstrapPayload(me)`. Hide staff-only or private fields based on `isStaff` / `me.id`.
- Add it to `BootstrapData` in `lib/store.tsx`.

## 3. Route handler (`app/api/<resource>/route.ts`)
Follow the checklist at the bottom of `docs/API.md`:
```ts
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth()            // or requireStaff / requireMediaEditor
  if ('response' in auth) return auth.response
  const { id } = await params
  const body = (await req.json().catch(() => ({}))) as { text?: string }
  const text = body.text?.trim() ?? ''
  if (!text || text.length > 500) return jsonErr('… tidak valid', 400)
  const db = getDb()
  // prepared statements only; BEGIN/COMMIT for multi-step writes
  return jsonOk(getBootstrapPayload(auth.member), 201)
}
```

## 4. Client store (`lib/store.tsx`)
- State slice with an empty initial value (never seed demo data client-side), set in `applyBootstrap`.
- Action via `runAction(() => apiJson<BootstrapData>(…))` → `applyBootstrap(data)` → `say(t('…'))`.
- Call `requireLogin()` first for user-only actions. Expose it from `auth` or `community` and add it to the `useMemo` deps.

## 5. UI (`components/pages/*.tsx`, route in `app/<route>/page.tsx`)
- New page: thin `app/<route>/page.tsx` + client component; add to `Page`/`PAGE_PATHS` in `lib/routes.ts` and `NAV` in `components/shell.tsx`.
- Use `ui-kit` (`PageTitle`, `Card`, `GlassButton`, `Modal`, `ConfirmDialog`, `Pills`, `Field`+`inputCls`). Tokens only — see `docs/DESIGN.md`.
- Handle empty state, guest state, and role-gated controls (cosmetic; server enforces).
- `maxLength` on inputs = server limit.

## 6. i18n (`lib/i18n.ts`)
Add every new key to BOTH `id` and `en`. Indonesian is the primary voice: warm, casual "kamu".

## 7. Docs
Update `docs/API.md` (endpoint row), `docs/DATABASE.md` (table/column), `docs/ROADMAP.md` (if it closes or creates debt).

## 8. Verify
Run the `remda-verify` skill.
