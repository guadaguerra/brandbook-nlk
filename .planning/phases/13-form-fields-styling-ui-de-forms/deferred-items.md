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
