---
phase: 13-form-fields-styling-ui-de-forms
plan: 02
subsystem: ui
tags: [react, zustand, tailwind, cva, forms, fieldset, accessibility]

# Dependency graph
requires:
  - phase: 13-form-fields-styling-ui-de-forms
    provides: "13-01 wave-0 de-risking (fieldset.tsx/helper.ts/variants.ts pre-refactor baseline)"
provides:
  - "Fieldset.active prop -> data-active attribute -> per-variant data-[active=true] ring/border in fieldsetVariants"
  - "Fieldset.labelId prop (controlled) + internal useId() fallback for the label <span> id"
  - "hasFieldValue(value) helper in src/components/forms/helper.ts, recursive-safe for the {from,to} range shape"
  - "Fieldset subscribes via a 5-key useShallow selector instead of the full FormControl object"
  - "Real data-disabled attribute on Fieldset's outer <div> (dead disabled:* pseudo-class removed)"
affects: ["13-05 Select", "13-06 Combobox", "13-08 DatePicker", "13-09 DateRangePicker"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "useShallow selector scoped to exactly the keys a component reads, instead of subscribing to the full store object (precedent: use-control-context.ts)"
    - "Prop hand-off for aria-labelledby wiring across a parent/child boundary where Context cannot reach (parent renders the child that owns the Provider) — labelId?: string generated via the PARENT's own useId(), passed down, reused verbatim on the parent's own Trigger aria-labelledby"

key-files:
  created: []
  modified:
    - src/components/forms/fieldset.tsx
    - src/components/forms/helper.ts
    - src/components/forms/variants.ts

key-decisions:
  - "D-09 implemented as a plain controlled prop (labelId?: string + internal useId() fallback), NOT the React Context sketch in 13-CONTEXT.md/13-RESEARCH.md — a rich field (Select/Combobox/DatePicker) is the PARENT that renders <Fieldset>, so a Context Provider Fieldset creates internally can never be observed by a useContext call in the rich field's own render (the rich field's fiber sits ABOVE Fieldset's Provider, not below it). This is a correctness fix over the plan's own literal wording, made explicit in the plan's <objective> 'Design correction' section and confirmed here as the final contract."
  - "resolveShowError/resolveColor (helper.ts) narrowed from FormControl to Pick<FormControl, ...> so they accept the useShallow selector's 5-key object directly, without a cast — keeps the exact-5-key must-have (D-05) intact without widening the selector back to the full control."
  - "infoTip's function-form prop signature changed from (control: FormControl) => ReactNode to (control: FieldsetControlState) => ReactNode (FieldsetControlState = the same 5-key Pick) for the same reason — the only real-world usage (showcase's `${control.value}` char-count demo) only ever read `.value`, so no functional loss."

requirements-completed: [UI-04]

# Metrics
duration: 6min
completed: 2026-07-19
---

# Phase 13 Plan 02: Fieldset D-05..D-09 Refactor Summary

**Fieldset gains a scoped useShallow store subscription, a recursive hasFieldValue helper for non-string values (arrays/Date/objects, including the empty `{from,to}` range shape), a real `data-disabled` attribute, an `active` prop for portaled-popup focus rings, and a caller-controllable `labelId` prop resolved via plain prop hand-off instead of React Context.**

## Performance

- **Duration:** ~6 min
- **Started:** 2026-07-19T04:29Z (approx, from prior STATE.md session marker)
- **Completed:** 2026-07-19T04:34Z
- **Tasks:** 2/2 completed
- **Files modified:** 3 (`fieldset.tsx`, `helper.ts`, `variants.ts`)

## Accomplishments

- `Fieldset` no longer subscribes to the full `FormControl` object — a `useShallow` selector limits re-renders to changes in exactly `{error, isTouched, isDirty, value, isDisabled}` (D-05).
- Non-string field values (arrays, `Date`, plain objects — including the `{from:null,to:null}` empty-range edge case a future `DateRangePicker` introduces) now correctly float or don't float the label, via the new `hasFieldValue` helper (D-06).
- The outer `<div>`'s dead `disabled:*` Tailwind pseudo-class (which can never match on a `<div>`) is replaced by a real, functioning `data-disabled` attribute driven by `state.isDisabled` (D-07).
- A new `active` prop drives `data-active` on the `<fieldset>` element, with a `data-[active=true]:` ring/border rule mirroring `focus-within:` added to all 5 variants in `fieldsetVariants` — this is the mechanism later rich fields (Select/Combobox/DatePicker) will use to show focus styling while their portaled popup content has DOM focus outside the `<fieldset>` subtree (D-08).
- A new `labelId` prop lets a parent rich field supply its own `useId()`-generated id, which `Fieldset` uses on its label `<span>` instead of generating its own — enabling correct `aria-labelledby` wiring on the rich field's own Trigger element with zero React Context involved (D-09).

## Task Commits

Each task was committed atomically:

1. **Task 1: D-05/D-06/D-07 — useShallow selector, hasFieldValue helper, real data-disabled** - `a1c622c` (feat)
2. **Task 2: D-08/D-09 — active prop / data-active ring + caller-controllable labelId** - `aabc44b` (feat)

**Plan metadata:** (this commit, follows)

## Files Created/Modified

- `src/components/forms/helper.ts` — added `hasFieldValue(value: unknown): boolean` (recursive, handles `null`/`undefined`/`""`/arrays/`Date`/plain objects); narrowed `resolveShowError`/`resolveColor` parameter types from `FormControl` to `Pick<FormControl, ...>` to accept the new 5-key selector shape directly.
- `src/components/forms/fieldset.tsx` — `useStore` subscription now uses a `useShallow` selector over exactly 5 keys; `hasValue` computed via `hasFieldValue(state.value)`; outer `<div>` gained `data-disabled={state.isDisabled || undefined}` and its CSS switched from dead `disabled:*` to `data-disabled:*`; new `FieldsetProps.active?: boolean` renders `data-active` on the `<fieldset>`; new `FieldsetProps.labelId?: string` resolves to `labelIdProp ?? useId()` and is applied as `id={labelId}` on both the `outside` and `inside` label `<span>` elements; `infoTip`'s function-form type narrowed to the new `FieldsetControlState` (`Pick<FormControl, "error"|"isTouched"|"isDirty"|"value"|"isDisabled">`) to match what the selector now actually passes.
- `src/components/forms/variants.ts` — each of the 5 `fieldsetVariants` variant entries (`solid`, `underline`, `outline`, `soft`, `glass`) gained a `data-[active=true]:` rule set mirroring that variant's existing `focus-within:` ring/border/fill treatment (ring for solid/outline, border for underline, background-fill intensity for soft, gradient-stop + border for glass).

## Decisions Made

- **D-09 design correction (already flagged explicitly in the plan's own `<objective>` block, confirmed here as the final, executed contract):** the plan's own text calls out that 13-CONTEXT.md's and 13-RESEARCH.md's literal wording (a React Context + `useFieldsetLabelId()` hook called inside the rich field's own component body) does not work for this composition direction — `Select`/`Combobox`/`DatePicker` are the PARENT rendering `<Fieldset>`, so any Context Provider `Fieldset` creates lives in a subtree the parent's own hook-call scope cannot see. The plan's corrected, executed design: `Fieldset` accepts an optional `labelId?: string` prop; the rich field generates its own `useId()`, passes it in, and reuses that same value directly on its own Trigger's `aria-labelledby` — a plain prop hand-off, zero Context, zero new export. **Later plans in this phase (13-05 Select, 13-06 Combobox, 13-08 DatePicker, 13-09 DateRangePicker) must read this SUMMARY's confirmed contract, not RESEARCH/PATTERNS' original Context-based sketch.**
- **Narrowed helper/prop types instead of casting:** rather than casting the `useShallow` selector's 5-key object to `FormControl` (which would silently violate D-05's "select ONLY these five" intent and risk a stale-full-object bug resurfacing later), `resolveShowError`/`resolveColor` in `helper.ts` and the `infoTip` function-form prop type in `fieldset.tsx` were narrowed to `Pick<FormControl, ...>` covering exactly what they read. Verified against the only real `infoTip` function-form consumer in the repo (`fieldset-section.tsx`'s char-count demo, which only reads `.value`) — no functional loss, `bun run tsc --noEmit` clean.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `resolveShowError`/`resolveColor`/`infoTip` type mismatch against the narrowed useShallow selector**
- **Found during:** Task 1 (D-05 useShallow selector)
- **Issue:** After switching `Fieldset`'s `useStore` call to a `useShallow` selector returning only `{error, isTouched, isDirty, value, isDisabled}` (per the plan's explicit D-05 must-have), the existing `resolveShowError(mode, state)`/`resolveColor(color, showError, state)` calls in `helper.ts` (typed to accept the full `FormControl`) and the `infoTip` prop's function-form (typed `(control: FormControl) => ReactNode`) failed `tsc` — the narrowed selector object structurally lacks the other ~10 `FormControl` fields (`name`, `schema`, `parent`, `store`, `status`, `isValid`, etc.).
- **Fix:** Narrowed `resolveShowError`/`resolveColor`'s `state` parameter types to `Pick<FormControl, "isDirty"|"isTouched">` / `Pick<FormControl, "error">` respectively (they only ever read those fields); added a local `FieldsetControlState` type alias in `fieldset.tsx` (`Pick<FormControl, "error"|"isTouched"|"isDirty"|"value"|"isDisabled">`) and used it for `infoTip`'s function-form signature instead of casting the selector's output to `FormControl`.
- **Files modified:** `src/components/forms/helper.ts`, `src/components/forms/fieldset.tsx`
- **Verification:** `bun run tsc --noEmit` exits 0; `npx eslint` on the 3 touched files exits clean; manual grep confirmed the only real `infoTip` function-form consumer in the repo (`fieldset-section.tsx`) only reads `.value`, unaffected by the narrower type.
- **Committed in:** `a1c622c` (part of Task 1 commit)

## Known Stubs

None — this plan modifies existing, fully-wired component code; no new UI surface with placeholder/empty data was introduced.

## Threat Flags

None — this plan's threat model (T-13-03, T-13-04) was already assessed in the plan itself and both are `accept` dispositions with no new surface introduced beyond what's already documented there.

## Self-Check: PASSED

- `src/components/forms/fieldset.tsx` — FOUND
- `src/components/forms/helper.ts` — FOUND
- `src/components/forms/variants.ts` — FOUND
- Commit `a1c622c` — FOUND (`git log --oneline --all | grep a1c622c`)
- Commit `aabc44b` — FOUND (`git log --oneline --all | grep aabc44b`)
- `bun run tsc --noEmit` — exits 0
- `npx eslint src/components/forms/fieldset.tsx src/components/forms/variants.ts src/components/forms/helper.ts` — exits 0, zero warnings/errors
- `bun run next build` — compiles successfully, `/showcase` and `/showcase/form` both render 200 with all 5 `fieldsetVariants` variants present and `data-[active=true]:` rules verified in the compiled className output for all 5 variants
- Project-wide `bun lint` fails with 222 pre-existing problems in unrelated files (`src/modules/forms/{hooks,types}/*.ts`, `src/types/global.d.ts`) — confirmed via `git stash` that this count is identical before and after this plan's changes; logged to `deferred-items.md`, out of scope per SCOPE BOUNDARY rule
