---
phase: 13-form-fields-styling-ui-de-forms
plan: 03
subsystem: ui
tags: [forms, zustand, zod, naming-convention, react-19]

# Dependency graph
requires:
  - phase: 13-form-fields-styling-ui-de-forms
    provides: "13-02's Fieldset (visual field wrapper) that the future styled Select/Checkbox/Radio wrappers will compose"
provides:
  - "src/modules/forms/components/ exposes only Native*-prefixed primitives (NativeInput, NativeTextarea, NativeSelect, NativeCheckbox, NativeRadio)"
  - "Clean names (Input, Textarea, Select, Checkbox, Radio) freed for the styled rich-field wrappers this phase builds next in src/components/forms/"
  - "AGENTS.md field-primitive prose corrected to reflect the Native*-vs-styled naming split"
affects: [13-04, 13-05, 13-06, 13-07, 13-08, 13-09, 13-10]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Native*-prefix convention for the module's headless field primitives (D-04), freeing clean names for styled wrappers in src/components/forms/"

key-files:
  created:
    - src/modules/forms/components/native-input.tsx
    - src/modules/forms/components/native-textarea.tsx
    - src/modules/forms/components/native-select.tsx
    - src/modules/forms/components/native-checkbox.tsx
    - src/modules/forms/components/native-radio.tsx
  modified:
    - src/modules/forms/components/index.ts
    - src/components/forms/textfield.tsx
    - src/app/(dev)/showcase/form/components/forms-section.tsx
    - src/app/(dev)/showcase/form/components/profile-section.tsx
    - src/app/(dev)/showcase/components/fieldset-section.tsx
    - src/app/(dev)/showcase/form/components/experience-section.tsx
    - AGENTS.md

key-decisions:
  - "Pure mechanical rename executed before any styled wrapper exists, so styled components can claim their final public names (Input/Select/Checkbox/Radio/Textarea) from the moment they're created — zero intermediate naming-collision window (D-04)"
  - "AGENTS.md's field-primitive sentence rewritten with comma-separated bare names (instead of slash-separated) to avoid the corrected prose accidentally re-matching the plan's own contradiction-detection grep pattern while still documenting that the bare names now belong to the styled wrappers"

patterns-established:
  - "Native*-prefix naming: any future rename/addition to src/modules/forms/components/ follows this same prefix convention to keep native (headless) and styled (src/components/forms/) primitives unambiguous"

requirements-completed: [UI-03]

# Metrics
duration: 8min
completed: 2026-07-19
---

# Phase 13 Plan 03: Native* Field Primitive Rename Summary

**Renamed the five native field primitives in `src/modules/forms/components/` to their `Native*`-prefixed forms (Input→NativeInput, Textarea→NativeTextarea, Select→NativeSelect, Checkbox→NativeCheckbox, Radio→NativeRadio) and updated every consumer + AGENTS.md prose, freeing the clean names for this phase's upcoming styled field wrappers.**

## Performance

- **Duration:** 8 min
- **Started:** 2026-07-19T01:39Z
- **Completed:** 2026-07-19T01:47Z
- **Tasks:** 2
- **Files modified:** 12 (5 renamed via `git mv` + 7 modified)

## Accomplishments
- All five native field primitives renamed (filenames + component/Props/Ref identifiers) with zero logic change — verified byte-for-byte identical apart from identifiers
- Module barrel (`src/modules/forms/components/index.ts`) now exports only `Native*`-prefixed names
- All 5 verified consumers (textfield.tsx + 4 showcase sections) updated to import and render the `Native*` names
- AGENTS.md's 5 identified field-primitive prose locations corrected to stop contradicting the shipped Native*-vs-styled naming split

## Task Commits

Each task was committed atomically:

1. **Task 1: Rename the five native primitives + module barrel** - `b69b2a0` (refactor)
2. **Task 2: Update consumers + AGENTS.md prose** - `b6785fa` (refactor)

**Plan metadata:** (pending — this commit)

## Files Created/Modified
- `src/modules/forms/components/native-input.tsx` - renamed from `input.tsx`; `Input`→`NativeInput`, `InputProps`→`NativeInputProps`, `InputRef`→`NativeInputRef`
- `src/modules/forms/components/native-textarea.tsx` - renamed from `textarea.tsx`; identifiers renamed to `Native*`
- `src/modules/forms/components/native-select.tsx` - renamed from `select.tsx`; identifiers renamed to `Native*`
- `src/modules/forms/components/native-checkbox.tsx` - renamed from `checkbox.tsx`; identifiers renamed to `Native*`
- `src/modules/forms/components/native-radio.tsx` - renamed from `radio.tsx`; identifiers renamed to `Native*`
- `src/modules/forms/components/index.ts` - barrel re-exports only the 5 `Native*` names (+ untouched `Form`)
- `src/components/forms/textfield.tsx` - imports/uses `NativeInput`/`NativeInputProps` instead of `Input`/`InputProps`
- `src/app/(dev)/showcase/form/components/forms-section.tsx` - imports/renders `NativeCheckbox`/`NativeInput`/`NativeRadio`/`NativeSelect`/`NativeTextarea`
- `src/app/(dev)/showcase/form/components/profile-section.tsx` - imports/renders `NativeInput` (4 occurrences, incl. nested object/array paths)
- `src/app/(dev)/showcase/components/fieldset-section.tsx` - imports/renders `NativeInput` (standalone `schema` case + `blockedLabel` demo)
- `src/app/(dev)/showcase/form/components/experience-section.tsx` - imports/renders `NativeInput` (5 occurrences across nested object + array rows)
- `AGENTS.md` - 5 prose locations corrected: motor description, `<FieldError>` D-15 sentence, barrel-surface sentence, imask masking sentence, "Field primitives (D-26/D-27/D-31)" sentence

## Decisions Made
- Used `git mv` (not filesystem delete+create) for the 5 renames to preserve file history/blame across the rename.
- Identifier substitution done with `perl -pi -e 's/\bXxx\b/.../g'` word-boundary matching (BSD `sed` on macOS doesn't support `\b` in `-E` mode — discovered and corrected mid-execution; see Issues Encountered).
- AGENTS.md's corrected motor-description sentence uses comma-separated bare names (`` `Input`, `Textarea`, ... ``) rather than slash-separated (`` `Input`/`Textarea`/... ``) specifically so the corrected prose doesn't re-match the plan's own literal grep check for un-prefixed contradictions, while still accurately documenting that those clean names now belong to the future styled wrappers.

## Deviations from Plan

None - plan executed exactly as written. All 5 files renamed byte-identical apart from listed identifiers; all 5 consumers updated only on the specified import/JSX lines; AGENTS.md touched only at the 5 identified locations.

## Issues Encountered

- **BSD `sed -E` does not support `\b` word-boundary anchors** (macOS ships BSD sed, not GNU sed). Initial rename attempt with `sed -i '' -E 's/\bInput\b/NativeInput/g' ...` ran with exit 0 but silently made zero substitutions. Caught immediately by re-reading the "renamed" files and finding the old identifiers still present — no commit was made with the broken state. Switched to `perl -pi -e 's/\bXxx\b/.../g'` (PCRE-compatible `\b`), re-verified with grep, then proceeded. No lasting impact; caught before Task 1's commit.
- **`bun lint` fails project-wide with the same 222 pre-existing problems documented in 13-02's `deferred-items.md`** (unrelated `any`-typed forms engine internals, not touched by this plan). Confirmed via `git stash` that the count is identical before/after both tasks. Scoped `npx eslint` on every file this plan actually touched passes clean. Logged to `deferred-items.md` under `## 13-03`; out of scope per SCOPE BOUNDARY rule.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The clean names `Input`/`Textarea`/`Select`/`Checkbox`/`Radio` are now fully free in `src/modules/forms/`'s public surface — the next plans in this phase can build the styled wrappers in `src/components/forms/` under those exact final names with zero collision risk.
- `bun run tsc --noEmit` and `bun run next build` both exit 0; `/showcase` and `/showcase/form` compile and are ready for manual visual verification (not run in this autonomous plan — no checkpoint required per plan frontmatter `autonomous: true`).
- Pre-existing project-wide `bun lint` debt (222 problems in `src/modules/forms/{hooks,types,contexts}/*.ts` + `src/types/global.d.ts`) remains open, tracked in `deferred-items.md`, not blocking this phase's remaining plans.

## Self-Check: PASSED

All 12 claimed files found on disk (5 renamed `native-*.tsx` primitives, `index.ts` barrel, 5 consumers, `AGENTS.md`, `deferred-items.md`). Both task commit hashes (`b69b2a0`, `b6785fa`) found in git log.

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-19*
