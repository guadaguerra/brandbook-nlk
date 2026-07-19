# Deferred Items — Phase 13

Out-of-scope discoveries logged during plan execution. Not fixed by the executor per the
SCOPE BOUNDARY rule (only auto-fix issues directly caused by the current task's changes).

## 13-02

- **`bun lint` fails project-wide (pre-existing baseline, unrelated to 13-02's files).**
  222 problems (192 errors, 30 warnings), all in `src/modules/forms/{hooks,types}/*.ts` and
  `src/types/global.d.ts` — `@typescript-eslint/no-explicit-any` and
  `@typescript-eslint/no-wrapper-object-types` violations in the pre-existing forms engine
  (D-06 "motor conservado", not rewritten by Phase 7 or this phase). Confirmed via
  `git stash` that the failure count is identical before and after this plan's changes.
  `npx eslint src/components/forms/fieldset.tsx src/components/forms/variants.ts
  src/components/forms/helper.ts` (the three files this plan touched) passes with zero
  errors/warnings. Not fixed here — out of scope for a Fieldset behavior refactor; flagging
  for a future dedicated lint-debt plan.

## 13-06

- **`bun lint` (bare, project-wide) still fails with the same pre-existing baseline (222
  problems: 192 errors, 30 warnings) as 13-02/13-03, unaffected by this plan's new
  `calendar/` submodule.** All failures live in `src/modules/forms/{hooks,types}/*.ts` and
  `src/types/global.d.ts` (`@typescript-eslint/no-explicit-any` /
  `@typescript-eslint/no-wrapper-object-types`), none of which this plan touches. Scoped
  `bunx eslint src/components/forms/calendar/` (all 6 files this plan created) passes with
  zero errors/warnings. `bun run tsc --noEmit` exits 0. Not fixed here — same pre-existing
  lint debt flagged in 13-02/13-03, still deferred to a future dedicated lint-debt plan.

## 13-03

- **`bun lint` still fails project-wide (same pre-existing baseline as 13-02, unaffected by
  this plan's rename).** 222 problems, identical count confirmed via `git stash` both after
  Task 1 (rename) and with Task 2's consumer changes applied — the pre-existing `any`-typed
  forms engine files (`src/modules/forms/{hooks,types,contexts}/*.ts`, `src/types/global.d.ts`)
  are untouched by this plan. Scoped `npx eslint` on every file this plan touched (5 renamed
  `native-*.tsx` primitives, `index.ts` barrel, 5 consumers, `AGENTS.md`) passes with zero
  errors (one expected "file ignored" warning for `AGENTS.md`, a markdown file outside
  eslint's glob). `bun run tsc --noEmit` and `bun run next build` both exit 0. Not fixed here —
  same pre-existing lint debt flagged in 13-02, still deferred to a future dedicated
  lint-debt plan.
