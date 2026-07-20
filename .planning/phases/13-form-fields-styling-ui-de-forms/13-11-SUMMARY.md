---
phase: 13-form-fields-styling-ui-de-forms
plan: 11
subsystem: ui
tags: [select, base-ui, forms, gap-closure, uat]

# Dependency graph
requires:
  - phase: 13-form-fields-styling-ui-de-forms
    provides: Select component (13-05), Fieldset box, --ui-* color CSS var system (D-09)
provides:
  - "Select dropdown selection check mark (G-02)"
  - "Select chevron always inside the Fieldset bordered box (G-03)"
  - "Select items/children collection API replacing the fixed options prop (G-04) -- pattern replicated by Combobox (13-12) and Radio (13-13)"
  - "Select standalone showcase demo value logging via useChangeValue (G-01, Select portion)"
affects: [13-12-combobox-gap-closure, 13-13-radio-gap-closure]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "items?: T[] + children?: ReactNode | ((item: T, index: number, array: T[]) => ReactNode) collection API: function children + items -> items.map(children); items without function children -> auto-render via the item component; no items -> children rendered as static JSX"
    - "Portaled popup color inheritance: applying color-${color} once on the popup container (ancestor in the DOM even though outside the React portal tree) instead of per-item, since CSS custom properties cascade through the DOM regardless of React portal boundaries"

key-files:
  created:
    - src/components/forms/select/option.tsx
  modified:
    - src/components/forms/select/types.ts
    - src/components/forms/select/select.tsx
    - src/components/forms/select/variants.ts
    - src/components/forms/select/index.ts
    - src/components/forms/index.ts
    - src/app/(dev)/showcase/form/components/select-section.tsx

key-decisions:
  - "SelectOptionData (renamed from SelectOption) is the data-shape type; SelectOption is now the exported item component -- distinct namespaces, no collision, matches how the codebase already separates FieldColor-style type exports from component exports"
  - "color-${color} moved from per-item className to the BaseSelect.Popup className -- SelectOption's 3-prop signature (value/disabled/children) has no color prop, and CSS custom properties inherit through the DOM tree to all Popup descendants regardless of the React Portal boundary, so a single Popup-level class preserves the exact same visual coloring as before with less duplication"
  - "BaseSelect.Root's items prop is cast `as never` (same pattern already used for `value`) because Base UI's items prop type (`{label,value}[]` shape) doesn't structurally align with the plan's fully generic `T[]`, and the codebase already accepts this cast pattern for Base UI generic prop mismatches"

requirements-completed: [UI-03]

# Metrics
duration: ~7min
completed: 2026-07-19
---

# Phase 13 Plan 11: Select Gap Closure (G-01/G-02/G-03/G-04) Summary

**Select dropdown items now show a real selection check mark, the chevron always stays inside the Fieldset's bordered box regardless of label length, and Select accepts either `items`+render-prop children or static `<SelectOption>` JSX -- the pattern 13-12 (Combobox) and 13-13 (Radio) will replicate.**

## Performance

- **Duration:** ~7 min
- **Started:** 2026-07-19T22:32:00-03:00 (approx, first commit 22:32:28)
- **Completed:** 2026-07-19T22:33:50-03:00
- **Tasks:** 3/3
- **Files modified:** 6 modified + 1 created

## Accomplishments
- New `SelectOption` item component: `BaseSelect.Item` + `BaseSelect.ItemIndicator` (lucide `Check`, only mounts when selected, resolved reactively by Base UI's own `selected` state) + `BaseSelect.ItemText` (G-02)
- `min-w-0` added to `selectTriggerVariants` + `min-w-0 truncate` on `BaseSelect.Value` + `shrink-0` on `BaseSelect.Icon` -- the chevron can no longer be pushed outside the Fieldset box by a long selected/placeholder label (G-03, critical)
- `Select<T>` now accepts `items?: T[]` + `children?: ReactNode | ((item: T, index: number, array: T[]) => ReactNode)`, replacing the fixed `options` prop; three resolution paths (function children + items, items without function children -> auto-render via `SelectOption`, no items -> static children as-is) all verified in the showcase (G-04)
- Standalone Select demo in `/showcase/form` logs its live value via `useChangeValue` on every change (G-01, Select portion -- Combobox/Radio portions are out of this plan's scope)

## Task Commits

Each task was committed atomically:

1. **Task 1: Contracts -- select/types.ts + select/option.tsx (G-02, G-04 groundwork)** - `73dc3da` (feat)
2. **Task 2: Select component -- items/children collection API (G-04) + chevron box-width fix (G-03)** - `f974db3` (feat)
3. **Task 3: Showcase -- migrate select-section.tsx to items/children API + useChangeValue logging (G-01)** - `106674f` (feat)

**Plan metadata:** (pending -- see final commit below)

## Files Created/Modified
- `src/components/forms/select/option.tsx` - New `SelectOption` item component (check mark + item text)
- `src/components/forms/select/types.ts` - `SelectOption` data type renamed to `SelectOptionData`; new `SelectItemRenderFn<T>` render-prop signature
- `src/components/forms/select/select.tsx` - `items`/`children` collection API, chevron/trigger `min-w-0` fixes, `color-${color}` moved to the Popup
- `src/components/forms/select/variants.ts` - `min-w-0` added to `selectTriggerVariants`
- `src/components/forms/select/index.ts` - Re-exports `SelectOption` component + `SelectOptionData`/`SelectItemRenderFn`/`SelectOptionProps` types
- `src/components/forms/index.ts` - Top-level barrel updated to the renamed/new exports
- `src/app/(dev)/showcase/form/components/select-section.tsx` - Migrated both existing demos to `items={}`, added a new demo block proving render-prop + static-children coexistence, added `useChangeValue` logging

## Decisions Made
- See `key-decisions` in frontmatter above (SelectOptionData/SelectOption split, Popup-level color class, `items as never` cast).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Moved `color-${color}` from per-item to Popup-level to prevent losing portaled item coloring**
- **Found during:** Task 2 (Select items/children collection API)
- **Issue:** The plan's literal `SelectOption` signature (`value`/`disabled`/`children`, no `color` prop) and the literal auto-render JSX sample (`<SelectOption key={item.value} value={item.value} disabled={item.disabled}>{item.label}</SelectOption>`, no color) would have dropped the `color-${color}` class that the previous inline `.map()` block applied to every popup item. Since `selectItemVariants` reads `--ui-bg`/`--ui-fg` (via `text-(--ui-bg)`, `data-highlighted:bg-(--ui-bg)/10`) and `BaseSelect.Item` renders inside a React Portal (outside the Fieldset's DOM subtree), removing the per-item color class would leave those CSS vars unset for every item, making the "highlighted" hover/keyboard-nav state render with no visible background tint (a real visual regression, not a cosmetic nit).
- **Fix:** Applied `color-${color}` once on `BaseSelect.Popup`'s className instead of per-item. CSS custom properties inherit through the actual DOM tree regardless of the React Portal boundary, so this is DOM-ancestor-equivalent to the old per-item application and preserves identical visual coloring for every popup-content shape (auto-rendered `SelectOption`, render-prop `SelectOption`, and hand-written static `SelectOption`) without requiring `SelectOption` itself to accept a `color` prop.
- **Files modified:** `src/components/forms/select/select.tsx`
- **Verification:** `bun run tsc --noEmit` exits 0; `bunx eslint` clean; `bun build` succeeds.
- **Committed in:** `f974db3` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Necessary for correctness (preserving existing brand-color highlight behavior in the dropdown). No scope creep -- single-line class relocation, no new props/API surface added beyond what the plan specified.

## Issues Encountered
- `BaseSelect.Root`'s `items` prop type (`{label, value}[]` shape) doesn't structurally accept a fully generic `T[]`. Resolved with `items={items as never}`, the same cast pattern the file already used for `value={... as never}` to work around Base UI's non-generic prop typing -- not a new pattern, just applied consistently.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- The `items`/`children` collection API pattern established here (function children + items, items-only auto-render, static-children-only) is the concrete contract 13-12 (Combobox) and 13-13 (Radio) will replicate for their own collection shapes.
- G-01 is only closed for Select's standalone demo in this plan -- Combobox and Radio's standalone demos still need their own `useChangeValue` logging in 13-12/13-13.

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-19*

## Self-Check: PASSED

All 7 created/modified source files verified present on disk; all 4 commits (73dc3da, f974db3, 106674f, 2e51118) verified present in git log.
