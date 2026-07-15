---
quick_id: 260715-3ed
slug: fieldset-control-binding
date: 2026-07-15
subsystem: components/forms
tags: [forms, fieldset, ui-primitives, showcase]
dependency-graph:
  requires: [src/modules/forms (ControlStore, FormControl, useControlContext, ValidatorError)]
  provides: ["Fieldset name/control binding", "reactive infoTip/errorTip"]
  affects: [src/app/(dev)/showcase/form]
tech-stack:
  added: []
  patterns: ["useControlContext + useStore(no selector) binding, mirrors useFormControl precedence (control ?? context ?? fallback)"]
key-files:
  created: []
  modified:
    - src/modules/forms/hooks/index.ts
    - src/components/forms/fieldset.tsx
    - src/components/forms/types.ts
    - src/app/(dev)/showcase/form/components/fieldset-section.tsx
decisions:
  - "FieldColor restricted to brand+neutral (Exclude success/warning/danger/info); danger is derived, never selected"
  - "Fieldset promoted to Client Component (subscribes with useStore) — reverts prior Server Component choice from 260715-09t"
  - "Module-level EMPTY_CONTROL_STATE constant (not a literal-per-call) to prevent useSyncExternalStore infinite loop when Fieldset has no name/control"
metrics:
  duration: ~25min
  completed: 2026-07-15
---

# Quick Task 260715-3ed: Fieldset control binding + showcase reorganization Summary

Closed the inert-callback gap left by 260715-09t: `Fieldset` now resolves a real `ControlStore` via `name` (form context) or `control` (external store) — the same precedence order as `useFormControl` — and both `infoTip`/`errorTip` function branches receive genuinely reactive, resolved data instead of a forced `null`.

## What Changed

**`src/modules/forms/hooks/index.ts`** — added `export * from "./use-control-context"` to the public barrel. `useControlContext`/`getControlByPath` were previously internal-only (imported by `FieldError`/`Form` via relative path); `Fieldset` lives outside the module in `src/components/forms/` and can only consume the public surface `@/modules/forms`. Verified no name collision with any other barrel export before adding.

**`src/components/forms/types.ts`** — `FieldColor` narrowed from `ColorUI` (8 values) to `Exclude<ColorUI, "success" | "warning" | "danger" | "info">` (brand + neutral only, 4 values). Feedback color is now derived from control state, never selected via prop.

**`src/components/forms/fieldset.tsx`** — full rewrite:
- Added `"use client"` (component now subscribes with `useStore`, reverting the Server Component decision from the prior pass).
- New props `name?: string` (resolved via `useControlContext`, also forwarded to the native `<fieldset name>` attribute) and `control?: ControlStore` (external store, same name as `Input`'s prop — documented divergence from `FieldError`'s `store` prop, not resolved here per plan's stated out-of-scope).
- Resolution precedence: `control ?? controlContext ?? emptyControlStore` (mirrors `useFormControl`).
- Single `useStore(resolvedControl)` call **without a selector** (so the full `FormControl` can be handed to `infoTip`).
- `infoTip`/`errorTip` function branches now always invoke: `infoTip(state)` receives the full `FormControl`, `errorTip(state.error)` receives just the `ValidatorError`. Zero inert branch.
- `resolvedColor` derivation: `Boolean(state.error) && (state.isTouched || state.isDirty) ? "danger" : color` — same on-any gate as `FieldError`'s default `mode`.
- **Critical fix applied exactly as the plan specified**: `EMPTY_CONTROL_STATE` is a module-level constant (not a literal returned fresh per `getState()` call). `Fieldset` subscribes without a selector, so a fresh-object-per-call fallback would make `useSyncExternalStore` see a new reference on every read and loop infinitely the moment any `Fieldset` is rendered without `name`/`control` (the common case — 11 of 13 instances in the showcase have no binding).

**`src/app/(dev)/showcase/form/components/fieldset-section.tsx`** — reorganized from a flat 6-item grid into four labeled groups (Variant / Color / Size / infoTip-errorTip). The tips group now binds two real `useFormControl` stores:
- `charCountControl` (`z.string().default("")`) — shared by both `Fieldset` and `Input` via the same `control` prop, feeding a live character-count `infoTip` function.
- `errorControl` (`z.string().min(3, "forms.min_length").default("ab")`) — invalid from construction; a `useEffect` (correctly keyed on the stable `errorControl.store` reference, not the snapshot) calls `markAsTouched()` on mount so the error is visible without user interaction.

## Verification Performed

- `bunx tsc --noEmit`: 0 errors (confirmed the intermediate state correctly rejected `color="danger"` as a compile error before Task 2 replaced the old showcase file that used it — proving `FieldColor`'s restriction is enforced).
- `bunx eslint src`: 219 problems (191 errors, 28 warnings) — identical to the pre-existing baseline in `src/modules/forms/*` and `src/types/global.d.ts` (unrelated owner WIP). Ran `eslint` scoped to exactly the four touched files: **zero errors, zero warnings**.
- `curl http://localhost:3001/showcase/form` → `200`, confirmed via the running dev server (PID 20356, `next-server v16.2.6`).
- Fetched the full page HTML and confirmed via grep/python inspection that: the four group headings ("Variant", "Color ...", "Size", "infoTip / errorTip") are present in the rendered markup; the "Search" fieldset renders `0 chars` (live `infoTip` function invoked with the real control's initial empty value); the "Username" fieldset renders the real i18n key `⚠ forms.min_length` from `errorTip` (invoked with the actual `ValidatorError`, not a hardcoded string).
- **Render-loop check (the plan's flagged hazard)**: captured `next-server` PID 20356 CPU time before/after 5 sequential requests (45.57s → 52.47s, i.e. bounded per-request cost, not runaway) and confirmed CPU returned to `0.0%` within 3s of idling afterward. Repeated `curl` fetches were deterministic (identical error text and group structure across 3 runs). No `Maximum update depth exceeded`, `Too many re-renders`, or Next.js dev error-overlay markers appeared in any response body. This confirms no SSR-side infinite loop; the `EMPTY_CONTROL_STATE` module-level-constant fix is exactly what prevents the client-side `useSyncExternalStore` loop hazard the plan called out (11 of 13 `Fieldset` instances in the showcase render with no `name`/`control`, hitting the `emptyControlStore` fallback path on every render).
- Traced the reactive wiring by code inspection (no browser automation tool available in this environment): `Input` and `Fieldset` in the "Search" example both call `useStore` on the **same** `charCountControl.store` Zustand instance — `Input`'s `onChange` → `controller.setValue(...)` → `store.setState(...)` → both subscribers re-render. This is genuine cross-component reactivity via a shared store, not a static demo. I could not literally simulate a keystroke through `curl`, so I cannot certify the live character increment visually — only that the wiring is structurally correct (same store, same `useStore` subscription mechanism `FieldError`/`Input` already rely on elsewhere in this codebase) and that the SSR-rendered initial state (`0 chars`) is correct.

## Deviations from Plan

None — plan executed exactly as written. Both target file replacements were applied verbatim; no bugs, blocking issues, or missing critical functionality were discovered during execution that required Rule 1/2/3 auto-fixes.

## Known Stubs

None. Both demo controls (`charCountControl`, `errorControl`) are real `useFormControl` instances wired end-to-end, not mocked/hardcoded data.

## Threat Flags

None. No new network endpoints, auth paths, file access, or schema changes — purely a client-side UI component binding change scoped to `src/components/forms/` and its showcase.

## Out of Scope (per plan, intentionally not addressed)

- `FieldError`'s `store` prop vs `Fieldset`/`Input`'s `control` prop naming inconsistency — documented in JSDoc, not resolved.
- `Fieldset` does not sync native `disabled`/`readOnly` with `control.isDisabled`/`control.isReadonly` — a future `TextField` wrapper will need to pass these explicitly.
- Restyling `Input`/`Select`/`Textarea`/`Checkbox`/`Radio` — deferred to Phase 13 per AGENTS.md D-18.
- Building `TextField`/`SelectField` composed wrappers — the design leaves the path open (verified: `Fieldset` never calls `createControl`/`useFormControl`, purely reads via `useControlContext`/`useStore`) but none are implemented here.

## Self-Check: PASSED

- `src/modules/forms/hooks/index.ts` — FOUND, contains `export * from "./use-control-context"`.
- `src/components/forms/fieldset.tsx` — FOUND, contains `useControlContext`, `EMPTY_CONTROL_STATE`, `name`/`control` props.
- `src/components/forms/types.ts` — FOUND, `FieldColor` uses `Exclude<ColorUI, ...>`.
- `src/app/(dev)/showcase/form/components/fieldset-section.tsx` — FOUND, contains four group headings and `useFormControl` usage.
- Commit `4629a62` (Task 1) — FOUND in `git log`.
- Commit `4752c49` (Task 2) — FOUND in `git log`.
