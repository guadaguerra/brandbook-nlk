---
quick_id: 260717-rzx
slug: fieldset-consolidar-todas-las-clases-des
date: 2026-07-17
one_liner: Fieldset's four hand-built class ternaries move into variants.ts as 8 named CVA exports (mold of tabs/variants.ts), fixing the lost focus-within ring (was solid-only, now shared across all 5 variants), the invalid transition-[colors,background] token, and dropping the now-unnecessary solid-only label color swap now that solid is a translucent /20 tint
tags: [forms, fieldset, cva, tailwind, refactor, organizational]
key-files:
  modified:
    - src/components/forms/variants.ts
    - src/components/forms/fieldset.tsx
metrics:
  duration: ~55min
  completed: 2026-07-17
---

# Quick Task 260717-rzx: Fieldset — consolidar todas las clases dispersas en `variants.ts` (CVA) + fix focus ring + fix `transition-[colors,background]` Summary

Purely organizational, behavior-preserving refactor (plus two mandated bug fixes and one justified simplification, all pre-approved in planning decisions D-1..D-6) of `src/components/forms/fieldset.tsx`. All hand-built class ternaries that lived inline in the component now live in `src/components/forms/variants.ts` as named `cva` exports, mirroring the multi-export mold already established by `src/components/tabs/variants.ts`.

## Task 1 — Reconstruct `variants.ts`: 8 CVA exports (commit `61c32ec`)

Replaced the single-export `variants.ts` (only `fieldsetVariants`) with 8 named exports, in JSX top-to-bottom order:

- `fieldRootVariants` — the outer `<fieldset>` (layout + disabled state), no variant axes (D-1: slots with zero real variation still get the full `cva` treatment to avoid leaving the "scattered classes" problem half-solved).
- `fieldLabelWrapVariants` — the `<label>` wrapper, no axes.
- `fieldOutsideLabelVariants` — the visible span when `labelPosition="outside"`, no axes.
- `fieldsetVariants` (kept its exact public name/API — barrel-exported) — the box. Base string now carries the focus ring (D-4 fix) + `min-w-0` + `transition-colors` (D-5 fix). `variant`/`size` axes unchanged from before. New `labelPosition`/`notch` axes declared **empty** (D-2) with all real `pt-*` content moved into 3 `compoundVariants` entries — same pattern as `paginationItemVariants`, chosen specifically to avoid `cva`'s string-concatenation hazard (an axis with real content plus `compoundVariants` targeting the same axis would emit conflicting `pt-*` tokens simultaneously, since `cva` never replaces, only concatenates).
- `fieldLegendVariants` — the NotchedOutline `<legend>`, no axes (only conditionally rendered, but the string itself never varies).
- `fieldFloatingLabelVariants` — the largest one. Base string now has `text-(--ui-bg)` fixed directly (D-3: no more per-variant color swap). `size`/`notch` axes empty, all positioning in 4 `compoundVariants` entries (3 non-notch sizes + 1 notch/chip case), content byte-identical to the old `floatingLabelClasses` minus the removed `restingLabelColor` branch.
- `fieldContentRevealVariants` — `size` is a direct axis (no `compoundVariants` needed, it's the only axis on this slot, no token-conflict risk).
- `fieldSideContentVariants` — shared by `startContent`/`endContent`, no axes.

**Two bug fixes applied in this pass:**
1. Focus ring (`focus-within:ring-2 focus-within:ring-(--ui-divider) focus-within:ring-offset-2 focus-within:ring-offset-background`) moved from the `SOLID` constant (where an uncommitted owner edit had accidentally isolated it, dropping it from the other 4 variants) back to the shared `fieldsetVariants` base string. All 5 variants now inherit it.
2. `transition-[colors,background]` (invalid — `colors` plural is not a real CSS `transition-property`, so the browser silently discards the whole declaration) replaced with `transition-colors`, Tailwind's shorthand covering `color`/`background-color`/`border-color`/etc., matching the pattern already used by `paginationItemVariants`/`breadcrumbItemVariants`/`avatarVariants`.

## Task 2 — Rewire `fieldset.tsx` to consume the 8 exports (commit `fc57486`)

Surgical diff on the existing file (not a rewrite):

- Import swapped from the single `fieldsetVariants` to all 8 names (alphabetical, mirroring the existing `./types` import style).
- Deleted the 4 hand-built blocks entirely, along with their now-obsolete explanatory comments (the rationale was relocated into `variants.ts` in Task 1, so it wasn't duplicated): `insidePtClass`, `restingLabelColor`, `floatingLabelClasses`, `contentRevealClasses`.
- Kept all derived-state JS (`hasNotch`, `resolvedSize`, `resolvedVariant`, `isLabelFloating`, etc.) untouched — those are booleans/enums, not classes, and stay in the component per the brief.
- Rewired the JSX: every element now calls its matching `xVariants()` export. The box `<fieldset>` no longer passes `"min-w-0"` or `insidePtClass` manually — both are now baked into `fieldsetVariants` itself (`min-w-0` in the base string, the `pt-*` band via `labelPosition`/`notch` compound variants).

Result: `fieldset.tsx` now only ever calls `xVariants(...)` + `cn()` to combine with `className`/`color-${resolvedColor}` — it never constructs a class string by hand.

## Task 3 — Playwright visual-parity verification (no file changes committed)

Fresh `bun dev -p 3010` instance (killed two stale `next-server` processes squatting on `:3000`/`:3001` from prior sessions first, per the known gotcha from 260716-1jp), Chromium installed via `npx playwright install chromium`, driven via a temporary Node script using the `playwright` npm package (installed into the session scratchpad, not the repo).

A temporary probe cell (`variant="outline"` + `size="sm"`, both `labelPosition="outside"` and `"inside"`) was added to `fieldset-section.tsx` for the two checks the existing showcase content couldn't cover on its own (`outline` isn't exercised at `size="sm"` anywhere in the shipped showcase, and the shipped Size grid only uses `variant="solid"`, which has no border to visibly cut). **Reverted via `git checkout` before finishing** — `git status`/`git diff --stat` confirm zero uncommitted changes to any tracked file after the revert.

Verified:
- **5 variants × outside/inside grid, at rest**: no text overlap, all labels legible.
- **Each of the 5 inside-variants, individually focused with padded (non-clipped) screenshots**: floating-label transition (shrink + move up, content reveal) works identically across all 5; **D-4 confirmed** — the blue focus ring (`ring-2 ring-(--ui-divider) ring-offset-2`) is now visible on all 5 variants (`solid`/`soft`/`outline`/`glass`/`underline`), not just `solid` as before the fix. (Note: element-scoped `.screenshot()` clips box-shadow/ring overflow — had to switch to `page.screenshot({ clip })` with manual padding to actually see the ring.)
- **D-3 confirmed**: `solid` + `labelPosition="inside"`, at rest and focused — label text (`text-(--ui-bg)` on `bg-(--ui-bg)/20`) is clearly legible in both states (screenshots `pair-solid-a-rest.png`/`ring-solid-focused-padded.png`).
- **Size grid (sm/md/lg × outside/inside)**, at rest and with the inside row focused — no overlap, consistent floating behavior at every size.
- **Notch border-cut, zoomed (`deviceScaleFactor: 3`, tight crop on the top-edge band)**: the native `<legend>` NotchedOutline technique still produces a genuine interruption in the gray border directly under the blue chip label — not a background mask.
- **Height parity, apples-to-apples**: initially compared `sm+outside` (variant `solid`, no border) against the notch probe (variant `outline`, `border-2`) and got a false alarm (40px vs 44px) — that 4px delta is just `outline`'s border thickness, unrelated to the refactor. Corrected by adding a matching `sm+outside` probe using the **same** `variant="outline"`, which produced exact parity: **44px = 44px**, confirming no regression of the `h-0`/`top-xs` fix from 260716-1jp.
- `/showcase` responded `200` throughout.
- `bunx tsc --noEmit` and `bunx eslint src` clean at repo scale (`eslint src` reports 220 problems / 192 errors, matching the documented pre-existing baseline in `src/modules/forms/**`, `src/types/global.d.ts`, and other showcase sections — confirmed zero of those errors reference `fieldset`/`forms/variants` via `grep`).

## Deviations from Plan

### Auto-fixed Issues

None — Tasks 1 and 2 matched the plan's exact specification (constants, exports, compound-variant entries, JSX wiring) with no bugs or missing functionality discovered during implementation.

### Verification methodology note (not a deviation, documented for transparency)

The plan's height-parity check ("sm+notch box vs. sm+outside box, same height") needed one correction during Task 3: the plan's `sm+outside` reference in the shipped showcase's Size section uses `variant="solid"` (no border), while the notch case requires `variant≠underline` with a visible border to test the actual cut — `outline` was used per the plan's own instruction. Comparing `solid` (no border) against `outline` (`border-2`) produced a real but irrelevant 4px delta (the border's own thickness, present on both `outside` and `inside+notch` `outline` boxes equally, so not a regression). Corrected by adding a matching `outline`+`sm`+`outside` probe alongside the `outline`+`sm`+`inside`+notch probe for a true apples-to-apples comparison, which confirmed exact parity (44px = 44px).

## Known Stubs

None.

## Threat Flags

None — no new network endpoints, auth paths, or trust-boundary changes. All changes are presentational (CSS/class organization) with two visual bug fixes and one justified simplification, all explicitly scoped in planning.

## Verification

- `bunx tsc --noEmit`: clean after every task (repo-wide, zero errors).
- `bunx eslint` scoped to `variants.ts`/`fieldset.tsx`: zero errors/warnings after every task.
- `bunx eslint src` (repo-wide, Task 3 close): 220 problems (192 errors + 28 warnings), matching the documented pre-existing baseline — confirmed via `grep` that none reference `fieldset`/`forms/variants`.
- `bunx prettier --check`: clean on `variants.ts`, `fieldset.tsx`, and the (reverted) `fieldset-section.tsx`.
- All plan-mandated `grep` assertions passed: zero `transition-[colors,background]`, `transition-colors` present, ring fragment within 3 lines of the base string, all 8 `export const` names present in `variants.ts`; zero `insidePtClass`/`restingLabelColor`/`floatingLabelClasses`/`contentRevealClasses` in `fieldset.tsx`; all 8 `xVariants(` call sites present.
- Playwright + Chromium visual verification (see Task 3 above) confirmed zero regressions outside the two sanctioned deltas (D-3 solid label color, D-4 ring restored on 4/5 variants) and the notch border-cut/height-parity behavior from 260716-1jp.
- `/showcase` responded `200` via a genuinely fresh dev server on an unused port (`:3010`, after killing two stale `next-server` processes on `:3000`/`:3001`).

## Self-Check

```
FOUND: src/components/forms/variants.ts
FOUND: src/components/forms/fieldset.tsx
FOUND commit: 61c32ec
FOUND commit: fc57486
CONFIRMED: git status clean (temporary probe cell in fieldset-section.tsx reverted)
```

## Self-Check: PASSED
