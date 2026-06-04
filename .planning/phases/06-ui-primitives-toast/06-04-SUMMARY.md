---
phase: 06-ui-primitives-toast
plan: "04"
subsystem: toast-infra-module
tags: [toast, base-ui, infra-module, aria-live, css-animation, i18n, context]
dependency_graph:
  requires: [phase-06-plan-02]
  provides: [toast-infra-module, useToast-hook, ToastProvider-component, d13-api]
  affects: [src/modules/toast/, root-layout-plan-06-08]
tech_stack:
  added: []
  patterns: [base-ui-toast-manager-context, useState-lazy-init, css-first-animation, color-class-axis]
key_files:
  created:
    - src/modules/toast/constants/toast.ts
    - src/modules/toast/types/toast.ts
    - src/modules/toast/store/toast.ts
    - src/modules/toast/components/toast-provider.tsx
    - src/modules/toast/components/toaster.tsx
    - src/modules/toast/hooks/use-toast.ts
    - src/modules/toast/index.ts
  modified: []
decisions:
  - "D-25 honored: Base UI Toast.Provider + createToastManager() used as the manager engine (no Zustand). store/toast.ts becomes a thin Context wrapper around the Base UI manager, maintaining the <… | null> contract required by the null-check hook."
  - "manager.close(id) maps to toast.dismiss(id); duration Infinity maps to Base UI timeout 0 (sticky) since Base UI does not accept Infinity as timeout."
  - "Toaster uses Toast.useToastManager() to get the toasts array and renders Toast.Root per toast inside Toast.Viewport — the standard Base UI headless pattern."
  - "error type maps to .color-danger CSS class (not .color-error) per template convention (AGENTS: danger not destructive)."
  - "toast.priority (high/low) is set on the toast object via manager.add(), not as a prop on Toast.Root — resolved during implementation after inspecting the Base UI API."
metrics:
  duration: "~7 minutes"
  completed: "2026-06-04"
  tasks_completed: 3
  tasks_total: 3
  files_modified: 0
  files_created: 7
---

# Phase 6 Plan 4: Toast Infra Module Summary

Módulo infra toast completo (`src/modules/toast/`) construido sobre Base UI's Toast primitive (D-25), envuelto detrás de `@/modules/toast/` con la API D-13 completa y el patrón de null-check canónico idéntico a `useAuth`/`useTheme`.

## Tasks Completed

| Task | Description | Commit |
|------|-------------|--------|
| 1 | constants/toast.ts + types/toast.ts + store/toast.ts (Base UI Context wrapper) | ddfbd86 |
| 2 | toast-provider.tsx (useState lazy-init) + toaster.tsx (aria-live, CSS animation, color axis) | a24164c |
| 3 | use-toast.ts (D-13 API, null-check) + index.ts (barrel, store internals not exported) | 94429f5 |

## What Was Built

### Task 1: constants + types + Context scaffold

- `constants/toast.ts`: `TOAST_TYPES = ["success", "error", "warning", "info"] as const` with derived `ToastType`, `DEFAULT_TOAST_DURATION = 4000`, `MAX_VISIBLE_TOASTS = 3`, `DEFAULT_TOAST_POSITION = "bottom-right"`. Spanish JSDoc mirroring `themes.ts`.
- `types/toast.ts`: `Toast` type (id, type, title?, description?, duration, action?) + `ToastOptions` partial. Named exports only.
- `store/toast.ts`: Thin Context wrapper around Base UI's `createToastManager()`. Exposes `ToastManagerContext = createContext<ToastManager | null>(null)` — the `| null` contract is mandatory for the null-check hook. No Zustand (D-25).

### Task 2: ToastProvider + Toaster

- `toast-provider.tsx`: `useState(() => createToastManager())` lazy-init (NOT useRef — `react-hooks/refs` rule). Wraps `<Toast.Provider toastManager={manager}>` with the custom `ToastManagerContext`. Renders `<Toaster/>` inside the provider. Accepts `limit` and `timeout` override props (D-15).
- `toaster.tsx`: Uses `Toast.useToastManager()` to access the toasts array. Renders `Toast.Viewport` → `Toast.Root` per toast with:
  - Type→color mapping: `success→color-success`, `error→color-danger` (template convention: danger not destructive), `warning→color-warning`, `info→color-info`
  - CSS-first animations off Base UI `data-[starting-style]`/`data-[ending-style]` attrs with `motion-reduce:transition-none` + `motion-reduce:translate-y-0`
  - Dismiss button `aria-label` via `useTranslations("ui")` key `ui.dismiss`
  - Fallback toast title via `useTranslations("ui.toast")` type-keyed (success/error/warning/info) when caller passes no title
  - `Toast.Action` rendered when `toast.actionProps` is present (Base UI's built-in action button prop)
  - No `dangerouslySetInnerHTML` anywhere (T-06-07 mitigated)

### Task 3: useToast() + barrel

- `hooks/use-toast.ts`: `use(ToastManagerContext)` → `if (!maybeManager) throw new Error("useToast must be used within a ToastProvider")`. Returns `Object.assign(toast, { success, error, warning, info, dismiss, promise })` (D-13 API):
  - `success(msg, opts?)` → `manager.add({ type: "success", timeout: 4000 })`
  - `error(msg, opts?)` → sticky, `timeout: 0` (Base UI's sticky value; D-15)
  - `warning(msg, opts?)` / `info(msg, opts?)` → `timeout: 4000`
  - `dismiss(id?)` → `manager.close(id)`
  - `promise(p, { loading, success, error })` → delegates to `manager.promise()` which handles the loading→success/error flow and re-throws on rejection
- `index.ts`: Exports `ToastProvider`, `useToast`, `TOAST_TYPES`, `DEFAULT_TOAST_DURATION`, `MAX_VISIBLE_TOASTS`, `type Toast`, `type ToastType`, `type ToastOptions`. Store internals (`createToastManager`, `ToastManagerContext`, `Toaster`) NOT exported — kept module-internal like `ThemeContext` in theme/.

## Decisions Made

- **Base UI manager API mapping**: `duration: Infinity` maps to `timeout: 0` (Base UI's sticky signal) because Base UI does not accept `Infinity` as a valid timeout number. Documented in the hook.
- **`priority` field**: The `priority: "high"/"low"` for aria-live assertive/polite is set on the toast object itself (via `manager.add({ priority: 'high' })`) — it is NOT a prop on `Toast.Root`. This was discovered by reading the Base UI implementation during Task 2.
- **Color mapping for error**: maps to `.color-danger` (not `.color-error`) per template convention documented in AGENTS.md (danger not destructive/error).
- **No Zustand**: D-25 explicitly overrides D-14. The store file is a thin Context re-export of Base UI's manager; the module follows the same `Context<X | null>` contract for the null-check hook.
- **`useToastManager()` usage in Toaster**: Base UI's `Toast.useToastManager()` reads the toasts array from the provider context. The Toaster renders each toast with full control over the markup — pure headless pattern.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] TypeScript null narrowing in useToast**
- **Found during:** Task 3
- **Issue:** After `if (!manager) throw`, TypeScript strict mode still considered `manager` as `ToastManager | null` inside nested function closures (TypeScript cannot narrow through function closure boundaries).
- **Fix:** Introduced `const maybeManager = use(...)` / `if (!maybeManager) throw` / `const manager = maybeManager` pattern to create a narrowed binding.
- **Files modified:** `src/modules/toast/hooks/use-toast.ts`
- **Commit:** 94429f5 (bundled with Task 3)

**2. [Rule 1 - Bug] Base UI createToastManager import resolution**
- **Found during:** Task 1
- **Issue:** `import { createToastManager } from "@base-ui/react/toast"` resolved to `export type *` in the `index.d.ts` (CJS path) making TypeScript treat it as type-only. Direct function wrapper approach also failed.
- **Fix:** Used `import { Toast } from "@base-ui/react/toast"` and called `Toast.createToastManager()` — the `index.parts.d.ts` (via the `Toast` namespace object) correctly exports it as a value.
- **Files modified:** `src/modules/toast/store/toast.ts`
- **Commit:** ddfbd86 (bundled with Task 1)

**3. [Rule 3 - Blocking] Toast.Viewport children is not a render function**
- **Found during:** Task 2
- **Issue:** Initial Toaster implementation tried to pass `(toasts) => toasts.map(...)` as `children` to `Toast.Viewport` — Base UI's Viewport does not support render-prop children. Toasts must be rendered by the consumer inside the Viewport using `useToastManager()`.
- **Fix:** Added `const { toasts } = Toast.useToastManager()` inside `Toaster` and rendered `Toast.Root` components directly as children of `Toast.Viewport`.
- **Files modified:** `src/modules/toast/components/toaster.tsx`
- **Commit:** a24164c (bundled with Task 2)

## Known Stubs

None. The module has real data flows backed by Base UI's toast manager.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: output-encoding | src/modules/toast/components/toaster.tsx | Toast title/description rendered as React children (auto-escaped). No dangerouslySetInnerHTML. T-06-07 mitigated. |
| threat_flag: info-disclosure | src/modules/toast/hooks/use-toast.ts | JSDoc documents that toast.error / toast.promise error branch must receive i18n generic copy, not raw Exception internals. Real codes go to Logger.onLog/Exception.onReport (T-06-08 — documented mitigation). |
| threat_flag: vendor-lockout | src/modules/toast/index.ts | Base UI imported ONLY inside src/modules/toast/*. Barrel never leaks @base-ui/react to consumers (T-06-09 mitigated). |

## Self-Check: PASSED

Files created:
- FOUND: src/modules/toast/constants/toast.ts (contains TOAST_TYPES, DEFAULT_TOAST_DURATION)
- FOUND: src/modules/toast/types/toast.ts (contains Toast, ToastOptions)
- FOUND: src/modules/toast/store/toast.ts (contains ToastManagerContext, createContext)
- FOUND: src/modules/toast/components/toast-provider.tsx (contains useState(() =>, Toast.Provider)
- FOUND: src/modules/toast/components/toaster.tsx (contains motion-reduce, useTranslations)
- FOUND: src/modules/toast/hooks/use-toast.ts (contains use(ToastManagerContext), must be used within)
- FOUND: src/modules/toast/index.ts (contains ToastProvider, useToast, no ToastManagerContext)

Commits exist:
- ddfbd86: feat(06-04): add toast module constants, types, and Base UI manager context
- a24164c: feat(06-04): add ToastProvider and Toaster components with Base UI + CSS animations
- 94429f5: feat(06-04): add useToast() hook with D-13 API and module barrel

TypeScript: zero errors in new code (bunx tsc --noEmit — one pre-existing error in layout.tsx from missing .next/types)
ESLint: zero errors in toast module (bun lint — one pre-existing error in src/types/intl.d.ts boundary violation)
