# Design system

Warm, friendly, youth-oriented. Rounded everything, "liquid glass" buttons, bold geometric headings, cream canvas in
light mode and warm charcoal in dark mode. Mobile-first: bottom dock on phones, pill top-nav from `md`.

## Tokens (`app/globals.css`)

| Token (Tailwind) | Light | Dark | Use |
| --- | --- | --- | --- |
| `bg-canvas` | `#faf7f2` | `#141312` | page background, inset wells inside cards |
| `bg-surface` | `#ffffff` | `#1f1d1b` | cards, modals |
| `text-ink` | `#18181b` | `#f5f3ef` | primary text |
| `border-line` | `#e5e0d8` | `#322f2c` | borders, dividers, skeletons |
| `text-muted` | `#6b645c` | `#a8a29a` | secondary text |
| `tangerine` | `#f97316` | — | primary brand / primary actions / prayer |
| `cobalt` | `#2563eb` | — | secondary actions, worship, media, info |
| `mint` | `#10b981` | — | success, attendance, confirmations |
| `amber` | `#f59e0b` | — | highlights, bookmarks, badges |
| rose `#e11d48` / stone `#78716c` | | | destructive / neutral (GlassButton tints) |

Fonts: headings **Plus Jakarta Sans** 600–800 (`font-heading`, auto on h1–h4, tracking −0.025em);
body **DM Sans** (`font-sans`). Role colours come from `ROLES` in `lib/data.ts`.

Radii: cards & modals `rounded-3xl`, inputs/wells `rounded-2xl`, buttons/pills `rounded-full`.
Spacing: page grid gaps `gap-5`, card padding `p-5`, list gaps `gap-3`.

## Components (`components/ui-kit.tsx`)

| Component | Notes |
| --- | --- |
| `GlassButton` | `tint` (tangerine/cobalt/mint/amber/stone/rose), `variant` solid/soft/**flat**, `size` sm/md/lg. Default `type="button"`. Use `flat` (solid, no gloss/glow/bounce) for the primary action of forms and task screens such as login/register. |
| `GlassNavLink` / `GlassLink` | Same look for Next `<Link>` / external `<a>` (add `rel="noopener noreferrer"` for `_blank`). |
| `Card` | Standard surface container. |
| `Modal` | Bottom sheet on mobile, centered dialog from `sm`. Focus trap, Esc to close, scroll lock. `wide` for `max-w-3xl`. |
| `ConfirmDialog` | Required for destructive actions. |
| `PasswordInput` | Password field with show/hide toggle, Caps Lock notice and optional `hint`; use inside `Field`. |
| `Pills` | Tab/filter group (`role="tablist"`). |
| `Field` + `inputCls` | Labelled input wrapper + shared input classes. |
| `PageTitle` | h1 + subtitle + optional action on the right. |
| `Avatar` | 12 pixel-octagon avatars named after the disciples (`DISCIPLES`). `anon` → grey "?". |
| `RoleBadge` | Coloured role pill. |

Animations: `.rise` (page/card enter), `.pop` (dialogs, celebrations), `.confetti`, `.scanline`. All are disabled by
`prefers-reduced-motion`.

## Auth pages (`components/pages/auth.tsx`)
Conventional, calm, single column (max ~26rem): title + one-line welcome, inline error (`role=alert`) above the
form, labelled fields, one full-width `flat` primary button with spinner while busy, switch link below the card.
Dev-only demo accounts live in a separate dashed panel under the card, never inside the form.

## UI rules
- One `h1` per page via `PageTitle`; section titles `h2 text-xl`.
- Always design empty, loading and error states (`no_results`, skeleton in shell, `LoadError`).
- Icon-only buttons need `aria-label`; toggles need `aria-pressed` / `aria-expanded`.
- Check every change in light + dark and at 360 px width (dock covers the bottom 6rem — `main` has `pb-32`).
- Text inputs use `text-base` (prevents iOS zoom) and carry `maxLength` matching the server limit. Placeholders use `text-muted` (≥4.5:1).
- White text on a tint needs ≥4.5:1: solid/flat buttons mix the tint 80% with black (tangerine #f97316 → ~#bf570e). Mint/amber solids use dark text.
- Don't introduce new colours or one-off shadows; extend the tokens here first.
- `components/ui/button.tsx` is an unused shadcn scaffold — prefer `GlassButton`.
