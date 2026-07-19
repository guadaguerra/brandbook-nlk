---
phase: 13-form-fields-styling-ui-de-forms
plan: 04
subsystem: ui
tags: [forms, textfield, textarea, zod, react-19]

# Dependency graph
requires:
  - phase: 13-form-fields-styling-ui-de-forms
    provides: "13-03's Native*-prefixed field primitives (NativeInput, NativeTextarea) that TextField composes"
provides:
  - "TextField supports type=\"textarea\", rendering NativeTextarea inside the same Fieldset-head composition as every other TextField type"
affects: [13-05, 13-06, 13-07, 13-08, 13-09, 13-10]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "TextField sentinel type=\"textarea\" branches render between NativeInput and NativeTextarea, sharing one Fieldset composition and one textFieldVariants className"
    - "Ref union resolved via targeted per-branch type assertion (NativeInputProps[\"ref\"] | NativeTextareaProps[\"ref\"]) instead of an any cast, since the two native ref types don't unify structurally"

key-files:
  created: []
  modified:
    - src/components/forms/textfield.tsx
    - "src/app/(dev)/showcase/components/fieldset-section.tsx"

key-decisions:
  - "TextFieldProps.type widened as an inline object member (NativeInputProps[\"type\"] | \"textarea\") rather than widening ControlProps's Pick<NativeInputProps, ...>, which would only have carried the native union, not the new sentinel"
  - "TextFieldProps.ref typed as NativeInputProps[\"ref\"] | NativeTextareaProps[\"ref\"] (picked from each native component's own Props, since neither NativeInputRef nor NativeTextareaRef is re-exported from the module barrel); each render branch resolves the union with a targeted type assertion (not any) to the specific ref type the mounted native component expects"

patterns-established:
  - "Rich TextField-style wrappers that branch across multiple native element shapes resolve their shared ref prop via per-branch assertions to the specific native Ref type, keeping the public prop surface a clean union without any"

requirements-completed: [UI-03]

# Metrics
duration: 5min
completed: 2026-07-19
---

# Phase 13 Plan 04: TextField `type="textarea"` Summary

**TextField now accepts `type="textarea"` and renders a `NativeTextarea` (no `mask`/`type` forwarded) inside the exact same `Fieldset`-head composition used for every native input type, demoed live in the showcase's `fieldset-section.tsx`.**

## Performance

- **Duration:** 5 min
- **Started:** 2026-07-19T04:53Z
- **Completed:** 2026-07-19T04:58Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- `TextField` branches its render on `type === "textarea"`: textarea branch mounts `NativeTextarea` (no `mask`/`type` props, which it doesn't accept); every other `type` value keeps the unchanged `NativeInput` branch, narrowed correctly by TypeScript's equality-check control flow analysis so the `type` prop passed to `NativeInput` stays exactly `NativeInputProps["type"]`.
- `ref` widened to `NativeInputProps["ref"] | NativeTextareaProps["ref"]` (picked from each native component's own `Props` type, since the module barrel doesn't re-export `NativeInputRef`/`NativeTextareaRef` directly) and resolved per-branch via a targeted type assertion — no `any` introduced, satisfying AGENTS.md's "no `any` without justification" rule.
- Showcase (`fieldset-section.tsx`) gained a new `TextField type="textarea"` demo card (label "Bio", `variant="solid"`, `labelPosition="outside"`, `schema={z.string().max(200, "forms.max_length").default("")}`) in its own grid row below the infoTip/errorTip grid, matching the file's established `grid grid-cols-1 gap-md md:grid-cols-3` pattern.

## Task Commits

Each task was committed atomically:

1. **Task 1: TextField type="textarea" branch** - `720e5a2` (feat)
2. **Task 2: Showcase demo — TextField type="textarea"** - `5ae9366` (feat)

**Plan metadata:** (pending — this commit)

## Files Created/Modified
- `src/components/forms/textfield.tsx` - `TextFieldProps.type` widened to `NativeInputProps["type"] | "textarea"`; `ref` widened to `NativeInputProps["ref"] | NativeTextareaProps["ref"]`; component body branches between `NativeTextarea` (textarea sentinel) and the pre-existing `NativeInput` (everything else), both wrapped in the same `Fieldset` and sharing `textFieldVariants({ variant })` as their className
- `src/app/(dev)/showcase/components/fieldset-section.tsx` - new demo grid section "type=\"textarea\" (NativeTextarea dentro del mismo box de Fieldset)" with one `TextField type="textarea"` card, inserted between the existing infoTip/errorTip grid and the blockedLabel grid

## Decisions Made
- Kept `ControlProps` (the `Pick<NativeInputProps, ...>` block) free of `type`/`ref` and declared both as explicit inline members on `TextFieldProps` instead — widening the `Pick` would only have propagated the native union (no room for the `"textarea"` literal), and `Pick`-ing `ref` from `NativeInputProps` alone would have lost the `NativeTextareaProps["ref"]` half of the union entirely.
- Resolved the ref-union-to-specific-branch problem with `ref as NativeInputProps["ref"]` / `ref as NativeTextareaProps["ref"]` per branch rather than declaring a shared `Ref<HTMLInputElement | HTMLTextAreaElement>` fallback — the assertion is exact (matches precisely what each native component's `ref` prop expects) and both native `Ref` types (`NativeInputRef`/`NativeTextareaRef`) carry a `.controller` field the generic HTML-element fallback would have dropped from the public contract.
- Added the showcase demo as its own new grid section (plan's second option) rather than squeezing it into the existing 3-item infoTip/errorTip grid, to avoid producing an uneven 4th item in an established `md:grid-cols-3` row.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- **Manual showcase visual verification (Task 2's stated "Manual: `bun dev`, visit `/showcase`" acceptance criterion) could not be completed.** `/showcase` sits behind an unrelated session auth gate in this environment (`GET /showcase` → `307` → `/login`) that has nothing to do with this plan's change. `bun run tsc --noEmit`, `bunx eslint` on both touched files, and `bun run build` (full production build, all routes compile) all passed clean, and the grep-based acceptance criteria (`type="textarea"` in both files, `NativeTextarea` import + render branch) all matched. Logged here rather than in `deferred-items.md` since it is a verification-environment limitation, not a code defect or scope-boundary item to defer.

## User Setup Required

None - no external service configuration required. (A logged-in session would be needed to manually eyeball `/showcase` in a browser, but that's pre-existing app behavior unrelated to this plan.)

## Next Phase Readiness

- `TextField` now has first-class multi-line support; future plans in this phase building further rich field wrappers (Select/Checkbox/Radio-styled equivalents) can follow the same sentinel-branch pattern if they ever need to compose more than one native shape behind a single public component.
- `bun run tsc --noEmit`, `bun run build`, and scoped `bunx eslint` on both touched files all exit 0.

## Self-Check: PASSED

Both modified files found on disk with the expected content (`src/components/forms/textfield.tsx` contains `NativeTextarea`/`"textarea"`; `src/app/(dev)/showcase/components/fieldset-section.tsx` contains `type="textarea"`). Both task commit hashes (`720e5a2`, `5ae9366`) found in git log.

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-19*
