# Deferred Items — Phase 07 forms-form-fields

## 07-08: `src/app/layout.tsx` — `Cannot find name 'LayoutProps'` (out of scope, environmental)

**Found during:** 07-08 Task 1 verification (`bunx tsc --noEmit`).

**Issue:** `bunx tsc --noEmit` reports `src/app/layout.tsx(38,56): error TS2304: Cannot find name 'LayoutProps'.` `LayoutProps<"/">` is a Next.js 16 ambient type generated into `.next/types/` at build/dev time (`tsconfig.json` includes `.next/types/**/*.ts`). This worktree has no `.next/` directory (`ls .next/types` → not found), so the ambient declaration was never generated.

**Confirmed unrelated to this plan:** reproduced identically with `git stash` (no-op, since the new hook file is untracked) — same single error, same line, before and after this plan's changes. Zero errors originate from `src/modules/forms/hooks/use-async-field-validation.ts` or any file this plan touches.

**Action taken:** None — out of scope per executor scope-boundary rule. Not fixed, not re-built to chase resolution.

**Recommended follow-up:** Run `bun dev` or `bun build` once in this worktree/branch to generate `.next/types/`, then re-run `bunx tsc --noEmit` to confirm the error clears on its own.

## 07-04: `ValidateState<T>` conditional-type widening exposed by ValidatorError shape tightening

**Found during:** 07-04 Task 1 (`types/common.ts` — `ValidatorError` shape change to `{key,params?}|null`, D-14).

**Issue:** `ValidateState<T = any>` (`types/common.ts`) uses a distributive conditional type:

```ts
export type ValidateState<T = any> = {
	readonly error: T extends Array<infer U> ? Array<ValidatorError> : T extends object ? Record<keyof T, ValidatorError> : ValidatorError
	readonly status: ValidatorStatus
}
```

Every call site (`getErrors`, `getAsyncErrors`, `validate`, `asyncValidate`, `reset`, `setValue` in `functions/control.ts`; `FormControlAction.validate`/`asyncValidate` in `types/control.ts`) uses the bare `ValidateState` (no generic argument), which defaults to `T = any`. TypeScript's conditional-type distribution over `any` collapses to the **union of all three branches**: `Array<ValidatorError> | Record<keyof any, ValidatorError> | ValidatorError`.

Previously this was masked because `ValidatorError` was `Record<string, any> | null` — an index-signature-bearing type structurally compatible (bidirectionally, in practice) with the other two union branches, so TypeScript never flagged the mismatch. Tightening `ValidatorError` to a nominal-ish `{ key: string; params?: ... }` shape (required `key` property, no index signature) breaks that accidental structural compatibility: a `Record<string, ValidatorError>` (aggregate error map) no longer satisfies `{ key: string }`, and vice versa.

**Affected files (errors surfaced by `bunx tsc --noEmit`, NOT in 07-04's file list):**
- `src/modules/forms/functions/control.ts` (multiple `No overload matches this call` / `.then(set)` mismatches — lines vary)
- `src/modules/forms/functions/array.ts`
- `src/modules/forms/functions/object.ts`
- `src/modules/forms/contexts/control.ts`

**Root cause is pre-existing** (the `any`-widening in `ValidateState<T>` predates 07-04) but was only surfaced now because `ValidatorError`'s shape narrowed. Fixing it properly requires threading a concrete `T` through `getErrors`/`getAsyncErrors`/`validate`/`asyncValidate` (currently non-generic or generic-but-untyped-at-the-`ValidateState`-callsite) in `functions/control.ts` — a file explicitly owned by sibling plan **07-02** (same wave, same base commit). Widening the fix into that file from 07-04 risks a direct edit collision with 07-02's own Finding-4 fix on the identical catch block.

**Action taken in 07-04:** Only the minimal, unavoidable fix was applied — `functions/control.ts`'s `getAsyncErrors` catch block (`{ async: true, data: error }` → `{ key: "forms.async_error" }` + `logger.error(...)`), matching the target D-14 shape and the `forms.async_error` i18n key already reserved for it in plan 07-10's catalog additions. This was necessary because the old shape no longer type-checks against the new `ValidatorError` at all (not just an artifact of the wider `any`-widening issue).

**Recommended follow-up:** After wave 2 merges (07-01..07-09), run `bunx tsc --noEmit` against the merged tree. If these errors persist, they need a dedicated fix (likely: make `getErrors`/`getAsyncErrors` generic `<T>` and have `functions/control.ts`'s `validate`/`asyncValidate`/`setValue`/`reset` explicitly parameterize `ValidateState<T>`; and have `types/control.ts`'s `FormControlAction<T>.validate`/`asyncValidate` return `ValidateState<T>` instead of bare `ValidateState`). This is a typing-only fix — no runtime behavior change — but touches `functions/control.ts` (07-02 territory) so should land as a small follow-up/repair task, not bundled into 07-04.
