---
phase: 13-form-fields-styling-ui-de-forms
plan: 12
subsystem: ui
tags: [combobox, base-ui, react, tailwind, gap-closure, uat]

# Dependency graph
requires:
  - phase: 13-11
    provides: "Select's G-04 items?:T[] + children (ReactNode | render-prop) collection API pattern, mirrored here for Combobox"
provides:
  - "Combobox with a collapsed Empty live-region gap (G-05 fixed)"
  - "Combobox chips rendering below/right of the Input, DOM-reordered so native <label> click-forwarding targets the input (G-06/G-07 fixed)"
  - "Combobox items?:T[] + children?:ReactNode|ComboboxItemRenderFn<T> API mirroring Select's G-04, preserving Base UI's real items-driven filtering"
  - "New ComboboxOption item component (BaseCombobox.Item + BaseCombobox.ItemIndicator)"
affects: [13-13, 13-15, form-fields-styling-remaining-gaps]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Empty live-region visual classes live on an inner child (span), never on BaseCombobox.Empty's own root -- keeps the a11y-mandated root mounted while collapsing to zero height when children is null"
    - "Native <label> click-forwarding targets the first labelable DOM descendant -- reordering BaseCombobox.Input before BaseCombobox.Chips fixes both visual placement and a click-propagation bug in one DOM-order change"
    - "items-driven collection API (G-04) adapted per-component: Select can map items statically (no real filtering to preserve), Combobox must always route items through BaseCombobox.Root's own items prop + List/Collection to keep real as-you-type filtering"

key-files:
  created:
    - src/components/forms/combobox/option.tsx
  modified:
    - src/components/forms/combobox/types.ts
    - src/components/forms/combobox/variants.ts
    - src/components/forms/combobox/combobox.tsx
    - src/components/forms/combobox/index.ts
    - src/components/forms/index.ts
    - "src/app/(dev)/showcase/form/components/combobox-section.tsx"

key-decisions:
  - "ComboboxOption renders label children directly (no separate ItemText sub-part) followed by BaseCombobox.ItemIndicator, unlike SelectOption which wraps children in BaseSelect.ItemText -- confirmed against Combobox's own item markup, which has no ItemText part"
  - "Color cascading for popup items moved to the BaseCombobox.Popup element (color-${color} class) instead of per-item, matching Select's approach -- ComboboxOption itself takes no color prop, relies on --ui-bg/--ui-fg cascading from the Popup ancestor"
  - "items-driven render-prop children (G-04, function form) is invoked by BaseCombobox.List with Base UI's own (item, index) signature -- wrapped to fulfil ComboboxItemRenderFn<T>'s 3-arg (item, index, array) contract by closing over items"

patterns-established: []

requirements-completed: [UI-03]

# Metrics
duration: ~15min
completed: 2026-07-20
---

# Phase 13 Plan 12: Combobox Gap Closure (G-05/G-06/G-07/G-04) Summary

**Combobox's Empty live-region gap collapsed, chips repositioned below the Input (fixing a click-anywhere-removes-a-chip DOM-order bug), and the items/children collection API extended from Select while preserving Base UI's real as-you-type filtering.**

## Performance

- **Duration:** ~15 min
- **Completed:** 2026-07-20
- **Tasks:** 3
- **Files modified:** 6 (1 created, 5 modified)

## Accomplishments

- G-05 fixed: `BaseCombobox.Empty`'s root stays bare (no visual classes); the "No results" text moved to an inner `<span>` (`comboboxEmptyVariants`), so the `role="status"` live region -- which Base UI's own doc comment forbids hiding/unmounting -- naturally collapses to zero height whenever there are results, eliminating the spurious gap above the first popup item.
- G-06 + G-07 fixed with a single DOM-order change: `BaseCombobox.Chips` now renders AFTER `BaseCombobox.Input` (wrapped together in a `flex flex-col gap-2xs` column), which both visually repositions the chips below/right of the input (G-06) and fixes the critical bug where clicking anywhere in `Fieldset`'s box (a native `<label>` with no `htmlFor`/`id`) synthesized a click on the first labelable descendant -- previously a chip's remove `<button>` -- silently deleting a chip (G-07). Verified against `ComboboxChipRemove.js` (no ancestor-click listener; the removal was purely the browser's native label-forwarding) and MDN's documented label-click-forwarding algorithm.
- G-04 extended to Combobox: `options: ComboboxOption[]` replaced with `items?: T[]` + `children?: ReactNode | ComboboxItemRenderFn<T>`. Unlike Select, Combobox always routes `items` straight through to `BaseCombobox.Root`'s own `items` prop and renders `BaseCombobox.List` (function children or a default `ComboboxOption` renderer) to preserve real text filtering; when `items` is omitted, `children` renders as static JSX directly inside `Root` (bypassing `.List`), relying on `ComboboxItem`'s own no-`items` self-filtering fallback -- documented as having no built-in text filtering (T-13-18, accepted trade-off).
- New `ComboboxOption` component (`BaseCombobox.Item` + `BaseCombobox.ItemIndicator`) exported from `combobox/index.ts` and `forms/index.ts`, mirroring `SelectOption`'s recipe.
- `combobox-section.tsx` migrated to the `items` API on both demos (standalone single-value + multi-value chips) and gained a reviewer note documenting the G-06/G-07 manual verification steps.

## Task Commits

Each task was committed atomically:

1. **Task 1: Contracts -- combobox/types.ts + combobox/option.tsx (G-04 groundwork) + variants.ts fixes (G-05, G-06)** - `1b69c1f` (feat)
2. **Task 2: Combobox component -- Empty gap fix (G-05), chip reorder+reposition (G-06/G-07), items/children API (G-04)** - `8a4d309` (fix)
3. **Task 3: Showcase -- migrate combobox-section.tsx to items/children API + regression note for G-05/G-06/G-07** - `64bb7f6` (test)

**Plan metadata:** committed alongside STATE.md/ROADMAP.md updates (see final commit).

## Files Created/Modified

- `src/components/forms/combobox/types.ts` - `ComboboxOption` (data shape) renamed to `ComboboxOptionData`; added `ComboboxItemRenderFn<T>`
- `src/components/forms/combobox/option.tsx` - new `ComboboxOption` item component (`BaseCombobox.Item` + `ItemIndicator`)
- `src/components/forms/combobox/variants.ts` - new `comboboxEmptyVariants` (Empty-child visual classes) and `comboboxChipsRowVariants` (chips row layout)
- `src/components/forms/combobox/combobox.tsx` - Empty gap fix, Input-before-Chips reorder, `items`/`children` API replacing `options`
- `src/components/forms/combobox/index.ts` - re-exports `ComboboxOption`, renamed types
- `src/components/forms/index.ts` - barrel re-exports updated to match
- `src/app/(dev)/showcase/form/components/combobox-section.tsx` - migrated both demos to `items`, added G-06/G-07 reviewer note

## Decisions Made

- Applied `color-${color}` at the `BaseCombobox.Popup` level (matching Select's pattern) rather than per-item, since `ComboboxOption` (like `SelectOption`) takes no `color` prop and relies on `--ui-bg`/`--ui-fg` cascading down from an ancestor.
- `ComboboxOption`'s children render directly (no `ItemText` wrapper) followed by the indicator, since Combobox's Base UI item markup has no `ItemText` sub-part (confirmed against the pre-existing inline `.map()` block before removing it).
- The render-prop `children` function passed to `BaseCombobox.List` is invoked with Base UI's native `(item, index)` two-arg signature; wrapped inline in `combobox.tsx` to satisfy the plan's 3-arg `ComboboxItemRenderFn<T>` contract (`(item, index, array) => ReactNode`) by closing over the `items` array -- an auto-fix (Rule 1) needed to make `tsc --noEmit` pass; not called out separately below since it was a same-task, in-flight correctness fix on code just written by this plan, not a pre-existing bug.

## Deviations from Plan

None - plan executed exactly as written. (The render-prop arity adjustment above was fixing code introduced in this same plan/task, not a deviation from the plan's design -- the plan's own `<action>` text specifies the 3-arg signature; Base UI's actual `List` render-prop only provides 2, so the wrapper was mechanically necessary to realize the plan's stated API, verified by `tsc --noEmit` passing.)

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Combobox's G-04/G-05/G-06/G-07 gaps from the owner's manual UAT pass are closed; `bun run tsc --noEmit` and `bun build` both pass cleanly (only the expected showcase-file errors appeared mid-Task-2, resolved by Task 3).
- Manual/visual confirmation of the popup gap, chip placement, and click-behavior fixes (per Task 3's acceptance criteria) is deferred to the owner's UAT pass over `/showcase/form`, consistent with how prior 13-XX gap-closure plans in this phase handle visual-only verification steps; automated checks (tsc, build, scoped eslint, a `curl -L` fetch of `/showcase/form` returning 200 with "No results" rendered once) all passed during execution.
- 13-13 and 13-15 remain to close the phase's other open UAT gaps.

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-20*

## Self-Check: PASSED

All 7 created/modified files and 3 task commit hashes (`1b69c1f`, `8a4d309`, `64bb7f6`) verified present on disk and in git history.
