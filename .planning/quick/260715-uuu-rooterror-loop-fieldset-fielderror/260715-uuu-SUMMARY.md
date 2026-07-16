---
quick_id: 260715-uuu
slug: rooterror-loop-fieldset-fielderror
date: 2026-07-15
one_liner: Static async-leaf guard in getRootError kills an infinite server-action loop; Fieldset now renders translated <FieldError> by default
tags: [forms, fieldset, root-validation, zod, bugfix]
key-files:
  created: []
  modified:
    - src/modules/forms/functions/zod-adapter.ts
    - src/modules/forms/functions/root-error.ts
    - src/components/forms/types.ts
    - src/components/forms/fieldset.tsx
    - src/components/forms/index.ts
    - "src/app/(dev)/showcase/form/components/fieldset-section.tsx"
metrics:
  duration: ~55min
  completed: 2026-07-15
---

# Quick Task 260715-uuu: Fix `getRootError` infinite loop + Fieldset consumes `FieldError` Summary

Three independent, atomically-committed fixes: (A) a pre-existing bug (introduced in Phase 07.2) where `getRootError` invoked an async refine's body on every root-level state aggregation, causing an infinite loop of real server-action calls; (B) `Fieldset` redesigned to render `<FieldError>` (translated) by default instead of a hand-rolled raw-key error; (C) showcase updated to demonstrate both fixes.

## Task 1 — `getRootError` infinite loop (own atomic commit `d3ca490`)

**Root cause:** `getObjectState`/`getArrayState` call `getRootError(rootSchema, value)` on **every** child control state change (D-36 reactive root validation). `getRootError`'s `try/catch` around `rootSchema.safeParse(value)` assumed it could safely "swallow" an async schema — false: Zod **invokes the async refine's body before throwing `$ZodAsyncError`**. Any object schema with an async leaf anywhere in its tree (e.g. `DemoFormBody.email`, which composes a sync `.email()` check with an async email-taken `.refine()` via `.and()` + `.meta({ async: true })`) fired that refine's side-effect — a real `checkEmailAvailable` server-action call — on every aggregation, i.e. on every keystroke in **any sibling field**, forever.

**Fix:** added `schemaHasAsyncLeaf(schema)` to `zod-adapter.ts` — a side-effect-free recursive walk (object → shape, array → element, intersection → flattened leaves) that detects any `.meta({ async: true })` leaf anywhere in the tree using only `getSchemaKind`/`getObjectShape`/`getArrayElement`/`flattenIntersection`/`isAsyncLeaf` (all pre-existing, never invokes `safeParse`). `getRootError` calls this guard **before** `safeParse` and short-circuits to `null` when an async leaf is present. The `try/catch` is kept only as a residual safety net for the already-documented anti-pattern of an unmarked `.refine(async)` (D-29) — not detectable without invoking it, out of scope to close (documented in the plan's "Fuera de alcance").

**Empirical verification (mandatory, not optional):**

1. **Unit-level** (scratchpad script, real `getRootError` import): pre-fix code invoked the async refine **5 times** over 5 simulated aggregations; post-fix code invoked it **0 times**. Sync root-level refines (cross-field, e.g. `password !== confirm`) still detected correctly (`rootError.key === "forms.password_mismatch"`) — no regression to existing sync behavior.
2. **Integration-level** (scratchpad script driving the REAL `createObject` engine from `contexts/object.ts` with a schema structurally identical to `DemoFormBody`, calling the REAL `checkEmailAvailable` server action from `forms-demo.email-check.actions.ts`): pre-fix, mounting the store + 5 keystrokes into the **unrelated** `name` field fired **6 real calls** to `checkEmailAvailable` (1 on mount + 5 on unrelated changes, matching the reported symptom exactly — `email: ""` on every call). Post-fix: **0 calls**.
3. **Real browser, real dev server** (Puppeteer against Chrome, headless, against the owner's actual `bun dev` process on `:3001`): loaded `/showcase/form`, typed 11 characters into the real `#demo-name` field (unrelated to email) of the `forms-section.tsx` `DemoFormBody` form, waited 3s past the debounce+latency window — **0 POST requests** to `/showcase/form` (the Next.js Server Action route) observed. As a sanity control, typing into the actual `#demo-email` field fired exactly **1** POST (debounced validation still works correctly — the fix didn't break the intended async check, only its erroneous repetition).

## Task 2 — Fieldset consumes `FieldError` (own atomic commit `8406b58`)

- Without an explicit `errorTip`, `Fieldset` now renders `<FieldError store={resolvedControl} mode={mode} className="block text-label text-danger" />` — same i18n-translated output the rest of the module already produces, instead of the raw key it used to interpolate by hand (`⚠ ${error.key}`-style).
- `errorTip` becomes a manual override: if provided (string/node/function), it replaces the default `<FieldError>` entirely; same visibility gate.
- New `mode` prop (`FieldMode = FieldErrorProps["mode"]`, added to `src/components/forms/types.ts` and re-exported from the barrel) replaces the hardcoded `state.isTouched || state.isDirty` gate with the same ladder `FieldError` uses (`never`/`always`/`on-dirty`/`on-touched`/`on-any`), default `"on-any"`. `errorTip` and the default `<FieldError>` respect the same `mode`.
- `infoTip` moved outside the box, into the same slot the error already occupied. Error and info are mutually exclusive (XOR on `hasVisibleError`).
- `color` default remains `"neutral"` (unchanged, confirmed per plan).
- `FieldError.store` vs `Fieldset.control` naming inconsistency is **not** resolved — explicit out-of-scope constraint from the plan and from the orchestrator prompt.

**Verified with a real browser (Puppeteer) against the running dev server**, not inferred from raw SSR HTML: after hydration, the "Username" Fieldset in the Tips showcase group shows `class="... color-danger"` on its box and `<span role="alert" class="block text-label text-danger">Debe tener al menos 3 caracteres</span>` — the **translated** Spanish string, not the raw `forms.min_length` key. (Note: I deliberately did not use the raw SSR HTML fetched via `curl` as evidence here, since it only reflects the pre-hydration/pre-`markAsTouched()` state — the box shows `color-secondary` and no error in that snapshot. Only the post-hydration, post-effect browser DOM proves the translated-error claim.)

## Task 3 — Showcase updates (own atomic commit `890d806`)

- "Variant" and "Size" groups now show two labeled rows each (`labelPosition="outside"` sub-heading + row, `labelPosition="inside"` sub-heading + row), keys prefixed (`outside-${x}`/`inside-${x}`) to avoid collisions.
- "Color" group unchanged.
- Tips group's "Username" example dropped its `errorTip={(error) => \`⚠ ${error.key}\`}` override — it now falls through to `Fieldset`'s default `<FieldError>`, showing the translated error live (no interaction needed, since the control is `markAsTouched()`'d on mount).
- Introductory paragraph updated to describe the new default-`<FieldError>` behavior and the error/info mutual-exclusivity.

Verified via browser DOM query: both `labelPosition="outside"` and `labelPosition="inside"` sub-headings render twice (once for Variant, once for Size) as expected.

## Deviations from Plan

**1. [Not a deviation, documented for transparency] `schemaHasAsyncLeaf` adds one new `@typescript-eslint/no-explicit-any` occurrence.** The plan's exact specified signature is `schemaHasAsyncLeaf(schema: ZodType<any>): boolean`, matching the established convention already used by every other function in `zod-adapter.ts` (`getSchemaKind`, `getObjectShape`, `getArrayElement`, `unwrapToCore`, etc. — 17 pre-existing `any` occurrences in this same file before this change). Implemented verbatim as specified. This is the same systemic pre-existing pattern (Zod's own generic variance forces `any` at these boundaries), not a new category of problem — confirmed via `git stash` diff: baseline was 191 total repo-wide `no-explicit-any`-driven errors before this task, 192 after (a single +1, entirely from this one intentional, plan-specified line). No other file introduces any new lint/type problem.

**2. [Recovery from a self-inflicted git accident — no code impact]** While re-running a baseline `eslint` comparison after all 3 commits, I ran `git stash && ... && git stash pop` out of habit (mirroring the pattern used earlier for pre-fix reproduction). Since my working tree was already fully committed, `git stash` had nothing to stash and printed "No local changes to save" — but the subsequent `git stash pop` then popped an **unrelated, pre-existing stash entry that belonged to the project owner** (`owner-wip: FieldError mode prop (out of phase 07.1 scope, breaks tsc — mode should be optional)`), producing a merge conflict in `src/modules/forms/components/field-error.tsx`. I resolved it by restoring the file to the committed `HEAD` state (`git checkout HEAD -- src/modules/forms/components/field-error.tsx`) and confirmed the owner's stash entry is still intact in `git stash list` (untouched, not dropped, not applied) so their WIP is preserved for them to resume separately. No repo file was left in a conflicted state; `git diff HEAD -- src/modules/forms/components/field-error.tsx` is empty. Re-ran the full verification suite (tsc, eslint, all three regression/integration/browser scripts) after the recovery to confirm nothing was disturbed.

## Known Stubs

None.

## Threat Flags

None — no new network endpoints, auth paths, or trust-boundary changes. `schemaHasAsyncLeaf` is a pure, side-effect-free static schema walk.

## Self-Check

```
FOUND: src/modules/forms/functions/zod-adapter.ts (schemaHasAsyncLeaf present)
FOUND: src/modules/forms/functions/root-error.ts (guard call present)
FOUND: src/components/forms/types.ts (FieldMode present)
FOUND: src/components/forms/fieldset.tsx (FieldError-consuming render present)
FOUND: src/components/forms/index.ts (FieldMode re-exported)
FOUND: src/app/(dev)/showcase/form/components/fieldset-section.tsx (label-inside mirror rows present)
FOUND commit: d3ca490
FOUND commit: 8406b58
FOUND commit: 890d806
```

## Self-Check: PASSED
