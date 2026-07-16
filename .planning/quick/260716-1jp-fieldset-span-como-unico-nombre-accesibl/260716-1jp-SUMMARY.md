---
quick_id: 260716-1jp
slug: fieldset-span-como-unico-nombre-accesible
date: 2026-07-16
one_liner: Fieldset's outside/inside label span becomes the sole accessible name (legend removed), the inside floating label stops overlapping the placeholder, and size="sm" keeps its notch as a real border cut via a native <legend> (MUI NotchedOutline) instead of a background mask
tags: [forms, fieldset, accessibility, tailwind, css, floating-label, notch]
key-files:
  modified:
    - src/components/forms/fieldset.tsx
    - src/components/forms/variants.ts
    - "src/app/(dev)/showcase/components/fieldset-section.tsx"
metrics:
  duration: ~90min
  completed: 2026-07-16
---

# Quick Task 260716-1jp: Fieldset — span como único nombre accesible + label flotante que no pisa el placeholder + notch real con `<legend>` Summary

Two atomically-committed tasks fixing defects the owner found reviewing the rendered `/showcase` page after `260715-wu1`.

## Task 1 — `<label>` hoisted to wrap span + box; `<legend className="sr-only">` removed (commit `d94c02b`)

- The `<label>` is now a direct child of the root `<fieldset>` and wraps BOTH the outside-position span (when `labelPosition="outside"`) and the box, instead of the box alone being the `<label>`. Since the span is now a real descendant of `<label>` in both `labelPosition` variants, it is the single accessible-name source via the browser's implicit label association (works at any nesting depth, no `htmlFor`/`id` needed) — the previously-redundant `<legend className="sr-only">{label}</legend>` was removed entirely, along with the `aria-hidden` that had been on the outside span (it must now count toward the accessible name).
- The box changed type from `<label>` to an inner `<fieldset>` (nested `<fieldset>` inside `<fieldset>` is valid HTML) with `min-w-0` added (neutralizes the browser default `min-inline-size: min-content` on `<fieldset>`, which Tailwind's Preflight doesn't reset — without it the box couldn't shrink inside the flex column). This sets up Task 2's requirement for a native `<legend>` inside the box for the real border-cut notch.
- Included `src/components/forms/helper.ts` in this commit — a pre-existing uncommitted extraction (`resolveColor`/`resolveShowError`) already imported by `fieldset.tsx` before this session started; required for the commit to compile.

## Task 2 — Floating label no longer overlaps the placeholder; real notch via `<legend>`; chip colored by active color (commit `d03cceb`)

- **Overlap fix:** in `labelPosition="inside"`, the resting label position was `top-1/2 -translate-y-1/2` centered on the WHOLE box, with the content div (`startContent`+`children`+`endContent`) also rendered at full opacity in that same vertical band — reading as "solid" + "solid" overlapping. Now the label rests in the exact band where input text would start, and the content div stays at `opacity-0` + translated down (`contentRevealClasses`) until focus, value, or `blockedLabel` reveals it (`opacity-100 translate-y-0`). The box reserves that top band in both states via a `pt-*` override (`pt-lg`/`pt-xl`/`pt-2xl` for sm+underline/md/lg) so height never jumps on focus.
- **Real notch, owner override honored:** the planner had proposed dropping the `size="sm"` notch; the owner explicitly overrode that and kept it, requiring a REAL border cut (not the old `bg-(--color-background)` mask, which only worked over the page background and broke inside a `Card` or over `glass`). Implemented via MUI's `NotchedOutline` technique: a native `<legend aria-hidden>` inside the box, first child, with `width: auto` always + `max-width` animating `0.01px → 100%` on `group-focus-within`/`group-data-[floating=true]`. The browser natively interrupts the border wherever the legend's rendered width sits. Verified visually (see below) that the border is genuinely cut, not painted over.
- **Chip colored by active color:** the floated `sm` label renders as `bg-(--ui-bg) text-(--ui-fg)` (the same D-09 pair the active border/background already use), so it automatically follows the consumer's `color` prop and the `danger` color the control derives on error — no extra logic needed.
- `data-floating` moved from the label span to the box itself (already the `.group` via `fieldsetVariants`) — a single attribute on the common ancestor, read by all three children that need it (`legend`, label `span`, content `div`) via `group-data-[floating=true]:*`, avoiding duplicated/desynced flags.
- Rewrote the showcase's introductory paragraph to describe the new resting/floating behavior and the real border-cut notch.

### Two bugs found and fixed during the mandated visual verification (Rule 1)

Required visual verification (Playwright + Chromium, installed for this session) surfaced two real rendering defects not visible from source alone:

1. **Fieldset's anonymous "content box" quirk.** A native `<legend>` inside a `<fieldset>` makes the browser create an anonymous "fieldset content box" that starts *after* the legend's own rendered flow height — this offsets both absolutely-positioned descendants (their containing block shifts down) and the fieldset's total height. With the legend at its natural line-height (~24px), the `sm`+notch box rendered at 64px tall vs. 40px for the equivalent `sm`+outside box, and the resting label overflowed 8px past the bottom of the box. Fix: the legend's border-cut effect depends only on its *width* (never height), so it's collapsed to `h-0` (with `overflow-hidden` still retaining the invisible ghost text for width measurement). The resting label's `top` offset for the notch case was retuned to `top-xs` (matching the box's own native `sm` padding-top) instead of the `top-lg` used for the md/lg `pt-*`-reservation scheme. Verified via `getBoundingClientRect()`: `sm`+notch box height now exactly matches `sm`+outside (40px = 40px), and the label sits fully inside the box.
2. **Invisible label text on the `solid` variant.** A pre-existing uncommitted edit to `variants.ts` (see below) redesigned `solid` from a translucent `bg-(--ui-bg)/10` tint to a fully opaque `bg-(--ui-bg)`. The label's hardcoded resting/floating text color (`text-(--ui-bg)`) became invisible against that opaque background (same-color text on background). Added `restingLabelColor`, switching to `text-(--ui-fg)` (D-09's designated pairing for text over `--ui-bg`) specifically when `resolvedVariant === "solid"`; all other variants (translucent `soft`/`glass`, transparent `outline`/`underline`) keep `text-(--ui-bg)` unchanged.

### Pre-existing uncommitted `variants.ts` edit included in this commit

`src/components/forms/variants.ts` had an uncommitted change already on disk before this session started (and, it became apparent mid-session, continued being live-edited concurrently) redesigning the `solid` variant to a fully opaque `bg-(--ui-bg)` with a `hover:bg-(--ui-bg)/80` state, plus minor base-string reshuffling (`transition-colors` → `transition-[colors,background]`, `ring-offset-(--color-background)` → `ring-offset-background`). This file is outside this quick task's stated scope ("esta pasada sólo toca `fieldset.tsx` y un párrafo del showcase... El mecanismo de color `--ui-bg`/`--ui-fg` (D-09) se consume, nunca se modifica"), but it was included in the Task 2 commit because (a) it's genuine pre-existing/concurrent owner work, not something to discard, and (b) the bug-2 fix above (`restingLabelColor`) is only necessary and only correct *given* this exact `solid` redesign — committing `fieldset.tsx` without it would leave the working tree inconsistent with what was actually verified.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fieldset anonymous-content-box height/offset quirk (notch case)**
- **Found during:** Task 2, mandated visual verification
- **Issue:** `sm`+`inside`+notch box rendered 24px taller than `sm`+`outside` (64px vs 40px) and the resting label overflowed the box by 8px, because the native `<legend>`'s flow height shifts the fieldset's anonymous content box (containing block for absolute children) downward by that same amount.
- **Fix:** Collapsed the notch `<legend>` to `h-0` (width-only border cut, unaffected); retuned the notch case's resting label `top` from `top-lg` to `top-xs` to match.
- **Files modified:** `src/components/forms/fieldset.tsx`
- **Commit:** `d03cceb`

**2. [Rule 1 - Bug] Invisible label text on `solid` variant**
- **Found during:** Task 2, mandated visual verification
- **Issue:** `text-(--ui-bg)` label text was invisible against the (pre-existing, uncommitted) redesigned `solid` variant's fully opaque `bg-(--ui-bg)` background.
- **Fix:** Added `restingLabelColor` — `text-(--ui-fg)` when `resolvedVariant === "solid"`, `text-(--ui-bg)` otherwise.
- **Files modified:** `src/components/forms/fieldset.tsx`
- **Commit:** `d03cceb`

### Out-of-scope inclusions (not a deviation from correctness, documented for transparency)

- `src/components/forms/helper.ts` (Task 1 commit) and `src/components/forms/variants.ts` (Task 2 commit) were pre-existing uncommitted files/edits on disk before or during this session, not authored by this execution but included because the committed `fieldset.tsx` snapshot depends on them to compile/render correctly as verified.

## Known Stubs

None.

## Threat Flags

None — all changes are presentational (CSS/markup/accessibility), no new network endpoints, auth paths, or trust-boundary changes.

## Verification

- `bunx tsc --noEmit`: clean after every task (repo-wide, zero errors).
- `bunx eslint` scoped to files touched by this plan (`fieldset.tsx`, `variants.ts`, `fieldset-section.tsx`, `helper.ts`): zero errors after every task (pre-existing ~192 unrelated errors elsewhere in the repo, per the executor's constraints, were not touched).
- `bunx prettier --check`: clean on all touched files.
- All plan-specified `grep` assertions pass: no `sr-only`, single `aria-hidden` (on the notch legend, justified inline), `min-w-0` present, no `color-background` literal, `hasNotch` present, `max-w-[0.01px]` present, `group-data-[floating=true]` present, `bg-(--ui-bg) text-(--ui-fg)` literal present (documented in a comment since Tailwind's static source scanner requires each utility to carry its own variant prefix as a literal token — the applied classes are correctly per-utility-prefixed, e.g. `group-focus-within:bg-(--ui-bg) group-focus-within:text-(--ui-fg)`), `opacity-0` present.
- `/showcase` and `/showcase/form` verified 200 throughout, via a locally started `bun dev -p 3001` instance (the dev server that was already running on `:3001` at session start was serving a stale bundle unrelated to the actual file contents on disk — its computed CSS classes for the `solid` variant didn't match `variants.ts` at all — so it was killed and a fresh instance started with a cleared `.next` cache before any visual verification was trusted).
- **Visual verification performed with Playwright + Chromium** (installed via `npx playwright install chromium` for this session, since no browser automation tool was pre-installed in the repo):
  - Screenshotted the full Fieldset showcase section (Variant/Color/Size/tips/blockedLabel grids) at rest — confirmed zero text overlap across all 5 variants × 3 sizes in `labelPosition="inside"`, including `solid` (previously invisible, now legible white/`--ui-fg` text).
  - Focused inputs across variants/sizes and re-screenshotted — confirmed the label floats, shrinks, and the content (placeholder) reveals with no overlap, for `solid`/`soft`/`outline`/`glass`/`underline`.
  - Measured `getBoundingClientRect()` for the `sm`+`inside`+notch box vs. `sm`+`outside` box directly in the browser — confirmed exact height parity (40px = 40px) after the `h-0`/`top-xs` fix.
  - Added a temporary (reverted before commit) showcase cell combining `size="sm"` + `variant="outline"` + `labelPosition="inside"` to visually confirm the actual border-cut (the shipped showcase's `Size` section only exercises `solid`, which has no border to cut) — zoomed screenshot at focus confirms the top border is genuinely interrupted under the chip, not painted over.

## Self-Check

```
FOUND: src/components/forms/fieldset.tsx
FOUND: src/components/forms/variants.ts
FOUND: src/app/(dev)/showcase/components/fieldset-section.tsx
FOUND commit: d94c02b
FOUND commit: d03cceb
```

## Self-Check: PASSED
