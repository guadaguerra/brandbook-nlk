---
phase: 13-form-fields-styling-ui-de-forms
plan: 01
subsystem: forms
tags: [zod, zustand, typescript, intl, forms-engine]

# Dependency graph
requires:
  - phase: 07 (Forms + Form Fields), 07.1, 07.2
    provides: The Zustand+Zod reactive-forms engine (`src/modules/forms/`), including `getSchemaKind`/`getDefaultValue`/`materializeField` (D-36 nested-materialization) and the `.and()` intersection escape hatch already proven for the sync/async split (D-28).
provides:
  - Verified confirmation (not assumed) that `.and()` self-intersection forces top-level `z.array(...)`/`z.object(...)` field schemas to classify as `scalar` via `getSchemaKind`, avoiding D-36 nested-materialization for Select-multi/Combobox-multi/DateRangePicker fields.
  - Ambient `Intl.Locale.prototype.weekInfo` TypeScript augmentation in `src/types/global.d.ts`, unblocking the calendar submodule's `tsc --noEmit` cleanliness.
affects: [13-04 (Select), 13-05 (Combobox), 13-06 (DatePicker + calendar), 13-07 (DateRangePicker)]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Multi-value/range field schema escape hatch: `z.array(T).and(z.array(T)).default([])` / `z.object(shape).and(z.object(shape)).default(v)` forces `getSchemaKind` to classify as `scalar`, so the field materializes as a `FormControl` (not a nested `FormArray`/`FormObject`) inside a parent `useFormObject` shape."
    - "Ambient ECMAScript proposal typing gaps get patched by appending a `declare global { namespace X { interface Y { ... } } }` block to `src/types/global.d.ts` (already a real module file via its `PolymorphicProps` exports — no `export {}` sentinel needed)."
key-files:
  created: []
  modified:
    - src/types/global.d.ts

key-decisions:
  - "The `.and()` self-intersection escape hatch (already established by D-28 for sync/async splits) is confirmed to work identically for structural (array/object) field schemas — Select-multi, Combobox-multi, and DateRangePicker in later plans can copy the pattern verbatim without re-deriving it."
  - "weekInfo works under Node 22 (this repo's actual SSR/server runtime) and under evergreen browsers (client runtime), which are the only two runtimes the calendar submodule will ever execute in — confirmed NOT to work under Bun's own JavaScriptCore-based script runtime, which is irrelevant since Bun is only used here as package manager / script runner, never as the JS engine serving app code."

patterns-established:
  - "Wave-0 spike protocol: throwaway verification scripts live in scripts/dev/, run once via `bun run`, and are deleted before the task is considered done — `git status --porcelain -- scripts/dev` must be empty."

requirements-completed: [UI-03]

# Metrics
duration: 2min
completed: 2026-07-19
---

# Phase 13 Plan 01: Wave-0 De-risking Summary

**Verified the `.and()` self-intersection escape hatch forces scalar classification for array/object field schemas, and added the ambient `Intl.Locale.weekInfo` TypeScript augmentation — both gating items resolved before any Select/Combobox/DatePicker/DateRangePicker code is written.**

## Performance

- **Duration:** 2 min
- **Started:** 2026-07-19T04:24:36Z
- **Completed:** 2026-07-19T04:26:12Z
- **Tasks:** 2 completed
- **Files modified:** 1

## Accomplishments
- Ran a Wave-0 spike (`scripts/dev/13-wave0-spike.ts`, deleted after passing) that exercised the repo's real `getSchemaKind`/`getDefaultValue` (`src/modules/forms/functions/zod-adapter.ts`) against the exact escape-hatch shapes RESEARCH proposed for Select-multi and DateRangePicker — both classified `scalar` and resolved the expected defaults.
- Added the `Intl.Locale.prototype.weekInfo` ambient augmentation to `src/types/global.d.ts`, confirmed clean under `tsc --noEmit` and functionally correct at runtime under Node 22.

## Task Commits

Each task was committed atomically:

1. **Task 1: Wave-0 spike — verify the `.and()` self-intersection escape hatch** - verify-only, no permanent files (script created and deleted within the task; nothing to commit)
2. **Task 2: Ambient `Intl.Locale.prototype.weekInfo` augmentation** - `945b6de` (feat)

**Plan metadata:** (this commit)

_Note: Task 1 produced no permanent artifact per its own spec ("throwaway verification script, removed before task completion") — its evidence lives in this SUMMARY, not in a commit._

## Files Created/Modified
- `src/types/global.d.ts` - Appended a `declare global { namespace Intl { interface Locale { readonly weekInfo: {...} } } }` block augmenting the ambient `Intl.Locale` interface (TS 5.9.3's bundled `lib.esnext.intl.d.ts` doesn't type it yet).

## Verified Escape-Hatch Pattern (for later plans to cite directly)

**Confirmed against installed `zod@4.4.3` and this repo's actual `getSchemaKind`/`getDefaultValue` (`src/modules/forms/functions/zod-adapter.ts`), not assumed.**

Array case (Select-multi / Combobox-multi):
```ts
const multiSelectSchema = z.array(z.string()).and(z.array(z.string())).default([]);
// getSchemaKind(multiSelectSchema) === "scalar"
// getDefaultValue(multiSelectSchema) === [] (plain empty array)
```

Object/range case (DateRangePicker):
```ts
const rangeSchema = z
	.object({ from: z.date().nullable(), to: z.date().nullable() })
	.and(z.object({ from: z.date().nullable(), to: z.date().nullable() }))
	.default({ from: null, to: null });
// getSchemaKind(rangeSchema) === "scalar"
// getDefaultValue(rangeSchema) deep-equals { from: null, to: null }
```

**Why it works (mechanism, not just result):** `getSchemaKind` calls `unwrapToCore(schema)` first, which only unwraps `default`/`optional`/`nullable`/`readonly`/`nonoptional`/`prefault` wrappers — it does NOT unwrap `intersection`. `.and()` produces `_zod.def.type === "intersection"`, which falls through `getSchemaKind`'s `if (type === "object") ... if (type === "array") ...` checks straight to the `"scalar"` default. `getDefaultValue` is unaffected by the intersection at all — it checks the schema `_zod.def.type === "default"` on the OUTERMOST wrapper as-passed (not unwrapped), and `.default(...)` is applied on top of the whole intersection in both patterns above, so `schema.parse(undefined)` resolves correctly regardless of what's inside.

**Downstream plans (Select, Combobox, DateRangePicker) can copy these two patterns verbatim** when declaring a multi-value or range field schema inside a parent `useFormObject` shape, with zero further verification needed against the engine.

## Decisions Made
- Confirmed (did not merely assume) the `.and()` escape hatch works for structural (array/object) schemas exactly as it already does for the scalar sync/async split (D-28) — no bespoke binding code is needed for Select-multi/Combobox-multi/DateRangePicker, contrary to RESEARCH's stated fallback path.
- `weekInfo` runtime verification was done via `node -e` (Node 22, this repo's actual SSR runtime) rather than `bun -e`, after discovering Bun's own JavaScriptCore-based script runtime does not implement `weekInfo` yet (`TypeError: undefined is not an object`). This is a non-issue for the calendar submodule: Next.js server code runs under Node.js (per `AGENTS.md`/`CLAUDE.md` — App Router server runtime, not Edge), and client code runs in the browser's own JS engine — Bun is only ever this repo's package manager / dev-script runner, never the engine serving `calendar/helpers.ts`. Flagging this explicitly so a later plan doesn't get a false negative running a quick `bun -e` sanity check against `weekInfo`.

## Deviations from Plan

None — plan executed exactly as written. The Bun-vs-Node runtime discovery above is documentation of a research nuance, not a deviation (the plan's acceptance criteria explicitly allowed "or equivalent" for the runtime check, and Node 22 is a valid equivalent — it's the RESEARCH-cited verification runtime).

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Both Wave-0 gating items are resolved. Plans 13-04 (Select), 13-05 (Combobox), 13-06 (DatePicker + calendar), and 13-07 (DateRangePicker) may proceed and cite this summary's verified escape-hatch pattern and `weekInfo` augmentation directly, without re-deriving or re-verifying either.
- No blockers.

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-19*

## Self-Check: PASSED

- FOUND: src/types/global.d.ts (weekInfo augmentation present)
- FOUND: 945b6de (feat(13-01): add ambient Intl.Locale.weekInfo augmentation)
