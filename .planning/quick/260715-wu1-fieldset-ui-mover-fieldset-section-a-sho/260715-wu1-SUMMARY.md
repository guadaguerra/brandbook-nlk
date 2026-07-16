---
quick_id: 260715-wu1
slug: fieldset-ui-mover-fieldset-section-a-showcase
date: 2026-07-15
one_liner: FieldError moves to components/forms as UI, Fieldset's box becomes a real <label>, FieldError now owns the errorTip contract, and Fieldset gains an underline variant + floating inside-label
tags: [forms, fieldset, field-error, ui-primitives, tailwind, accessibility]
key-files:
  created:
    - src/components/forms/field-error.tsx
    - "src/app/(dev)/showcase/components/fieldset-section.tsx"
  modified:
    - src/modules/forms/components/index.ts
    - src/components/forms/index.ts
    - src/components/forms/types.ts
    - src/components/forms/variants.ts
    - src/components/forms/fieldset.tsx
    - "src/app/(dev)/showcase/form/components/array-methods-section.tsx"
    - "src/app/(dev)/showcase/form/components/forms-section.tsx"
    - "src/app/(dev)/showcase/form/components/control-section.tsx"
    - "src/app/(dev)/showcase/form/components/profile-section.tsx"
    - "src/app/(dev)/showcase/form/components/experience-section.tsx"
    - "src/app/(dev)/showcase/form/page.tsx"
    - "src/app/(dev)/showcase/page.tsx"
metrics:
  duration: ~35min
  completed: 2026-07-15
---

# Quick Task 260715-wu1: Fieldset UI — mover fieldset-section a showcase, FieldError decide errorTip, label flotante + variant underline Summary

Three independent, atomically-committed changes: (A) mechanical moves with zero behavior change; (B) `FieldError` gains a single `errorTip` contract and becomes the sole decider of error content, `Fieldset`'s box becomes a real `<label>`; (C) a new `underline` variant plus floating-label behavior for `labelPosition="inside"`.

## Task 1 (Parte A) — Mechanical moves (commit `c84a559`)

- `src/modules/forms/components/field-error.tsx` → `src/components/forms/field-error.tsx` (`git mv`). `FieldError` is UI, not binding-logic (unlike `Form`/`Input`/`Checkbox`/`Radio`/`Select`/`Textarea`), so it belongs next to `Fieldset`. Its two relative imports (`../hooks/use-control-context`, `../types/control`) collapsed into a single `import { ControlStore, FormControl, useControlContext } from "@/modules/forms"` — same pattern `fieldset.tsx` already used. Function body byte-identical in this task.
- `src/modules/forms/components/index.ts` no longer re-exports `FieldError`; `src/components/forms/index.ts` re-exports it from `./field-error`; `src/components/forms/types.ts` sources `FieldErrorProps` from `./field-error` instead of `@/modules/forms`.
- `fieldset.tsx` and the five `showcase/form/components/*.tsx` files that imported `FieldError` from `@/modules/forms` now split that into a separate `import { FieldError } from "@/components/forms"` line, leaving their other `@/modules/forms` imports untouched.
- `src/app/(dev)/showcase/form/components/fieldset-section.tsx` → `src/app/(dev)/showcase/components/fieldset-section.tsx` (`git mv`, zero content change in this task — it only used absolute imports already). Unmounted from `showcase/form/page.tsx`, mounted from `showcase/page.tsx` right after `<CardSection />` and before `<BadgeSection />` (Fieldset is a visual layout primitive like Card).
- Verified both `/showcase` and `/showcase/form` respond 200 via a local `bun dev -p 3001` instance before committing.

## Task 2 (Parte B) — FieldError owns errorTip; box becomes `<label>` (commit `c443f85`)

- `FieldError` gained `errorTip?: React.ReactNode | ((message: string) => React.ReactNode)`. Contract: `undefined` → default translated message; function → invoked with the **already-translated** message, its return value replaces the render (extension); node/string literal → replaces the message entirely (pure override). Implemented by computing `message = t(error.key, params)` first, then deriving `content` from the three-way rule.
- `FieldErrorTip` type added to `src/components/forms/types.ts` (`FieldErrorProps["errorTip"]`) and re-exported from the barrel.
- `Fieldset.errorTip` retyped from its old bespoke union (`React.ReactNode | ((error: NonNullable<ValidatorError>) => React.ReactNode)`) to `FieldErrorTip` — pure pass-through now. The `errorOverrideContent` calculation and the `errorTip !== undefined ? ... : <FieldError .../>` branch were removed entirely; `Fieldset` now always renders `<FieldError store={resolvedControl} mode={mode} errorTip={errorTip} className="block text-label text-danger" />` when `hasVisibleError`. `ValidatorError` import dropped from `fieldset.tsx` (no longer referenced).
- The box `<div className={fieldsetVariants(...)}>` became a `<label className={fieldsetVariants(...)}>`. A native `<label>` wrapping a labelable control associates implicitly — no `htmlFor`/`id` needed — restoring click-to-focus on any part of the box. Documented the single-control assumption inline (breaks if `Fieldset` ever wraps more than one native control, e.g. a checkbox group).
- Accessibility: kept `<legend className="sr-only">` in both `labelPosition` branches. For `outside`, the visible label span stays a **sibling** of the new `<label>` (not a descendant) — the legend remains the only reliable accessible name source there. For `inside`, the span is now a **descendant** of the `<label>`, so it lost its `aria-hidden` attribute — its text now counts as the real accessible name via the browser's implicit-association algorithm. This leaves an intentional `fieldset > legend` + `label` redundancy (documented inline), not a duplicate annotation.

## Task 3 (Parte C) — `underline` variant + floating inside label (commit `56abb26`)

- `FieldVariant` gained `"underline"` (`VariantUI | "underline"`, mirroring `TabsVariants`).
- `fieldsetVariants`: the shared `rounded-xl` moved out of the base string into each of `solid`/`soft`/`outline`/`glass` individually (mirroring `tabListVariants`'s per-variant radius). New `underline` entry: no side/top borders, transparent background, `border-b-2 border-(--ui-divider)` at rest → `group-focus-within:border-(--ui-bg)`, `rounded-t-sm` (mirrors `tabTriggerVariants.underline`'s radius choice). Explicitly did **not** copy `tabListVariants`'s `bg-surface`/`bg-base` tint treatment into the 4 existing variants — those keep the D-09 `--ui-bg`/`--ui-fg` mechanism untouched; only geometry/motion were aligned to tabs.
- `Fieldset` gained `blockedLabel?: boolean` (default `false`) — forces the floating state regardless of focus/value, covering the deliberately-unimplemented `startContent` trigger.
- `hasValue` computed from `state.value` treating `null`/`undefined`/`""` as empty and `0` as a value (no naive `Boolean()` check). `isLabelFloating = Boolean(blockedLabel) || hasValue`.
- The `labelPosition="inside"` span (already non-`aria-hidden` from Task 2) is now `position: absolute` (removed from the box's flex-col flow entirely — this is what keeps `inside` box height comparable to `outside` for the same size, no `py-*` trimming was needed since the label no longer occupies its own flow row), vertically centered at rest (`top-1/2 -translate-y-1/2 text-body`), and floats via **two triggers that resolve to the identical target classes**: `group-focus-within:*` and `data-[floating=true]:*` (driven by the new `data-floating` attribute). Both triggers always carry the same literal class list per size branch — composed via a plain `size === "sm" ? ... : ...` conditional in the component body (never a new `cva` axis crossed with `size`/`variant`, per D-09).
  - `size !== "sm"` (md/lg): floats to `top-2 -translate-y-1/2 text-label`, staying inside the box's own padding.
  - `size === "sm"`: floats to `top-0 -translate-y-1/2 text-label`, straddling the box's top border, plus `bg-(--color-background) px-2xs` to mask the border line underneath (Material notched-outline approximation via solid overlay, not a real stroke clip — matches the "fuera de alcance" note in the plan).
- `src/app/(dev)/showcase/components/fieldset-section.tsx`: `VARIANTS` retyped to `FieldVariant[]` (imported from `@/components/forms`) and extended with `"underline"`; both Variant grids bumped from `md:grid-cols-4` to `md:grid-cols-5`. New "blockedLabel" example group added below the infoTip/errorTip group, showing an `inside` Fieldset with `blockedLabel` and no value/focus. Intro paragraph rewritten to describe the delegated `errorTip` contract and the new `underline` variant / floating-label behavior.

## Deviations from Plan

None — plan executed exactly as written across all three tasks.

## Known Stubs

None.

## Threat Flags

None — no new network endpoints, auth paths, or trust-boundary changes. All changes are presentational (CSS/markup) or type-level.

## Verification

- `bunx tsc --noEmit`: clean after every task (repo-wide, zero errors).
- `bunx eslint src`: zero errors/warnings in every file touched by this plan (repo has ~192 pre-existing `no-explicit-any`/`no-wrapper-object-types` errors in `src/modules/forms/**` and unrelated showcase files predating this task — confirmed unrelated by running `eslint` scoped to only the files this plan touched, output clean each time).
- `/showcase` and `/showcase/form` verified 200 via a local `bun dev -p 3001` instance after each task; `/showcase` response body confirmed to contain the "Fieldset" section heading with no `Internal Server Error`/`Application error` markers.

## Self-Check

```
FOUND: src/components/forms/field-error.tsx
CONFIRMED ABSENT: src/modules/forms/components/field-error.tsx
FOUND: src/app/(dev)/showcase/components/fieldset-section.tsx
CONFIRMED ABSENT: src/app/(dev)/showcase/form/components/fieldset-section.tsx
FOUND commit: c84a559
FOUND commit: c443f85
FOUND commit: 56abb26
```

## Self-Check: PASSED
