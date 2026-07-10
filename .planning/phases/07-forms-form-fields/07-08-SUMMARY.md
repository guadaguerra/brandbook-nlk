---
phase: 07-forms-form-fields
plan: 08
subsystem: forms
tags: [react, zustand, async-validation, debounce, abortcontroller, useeffect]

# Dependency graph
requires:
  - phase: 07-forms-form-fields
    provides: "useControlContext (07-03) y ValidatorError/ControlStore shapes (07-04)"
provides:
  - "useAsyncFieldValidation(name, fn, opt) — hook dedicado para validacion async server-backed con debounce opcional, cancelacion, y last-wins"
affects: ["07-09", "07-10", "07-11", "phase-08-authentication"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Async field validation orquestada fuera del motor nativo (D-09) para evitar las race conditions de asyncValidators/getAsyncErrors"
    - "Generation counter + AbortController para proteccion last-wins en efectos async client-side"

key-files:
  created:
    - src/modules/forms/hooks/use-async-field-validation.ts
  modified:
    - src/modules/forms/hooks/index.ts

key-decisions:
  - "El hook nunca lanza si el control es null (a diferencia de useToast) -- el control puede legitimamente no existir aun en el primer render"
  - "opt.debounce es opcional por-campo, sin default global (D-10) -- setTimeout usa opt.debounce ?? 0"

requirements-completed: [FORM-04]

# Metrics
duration: ~20min
completed: 2026-07-10
---

# Phase 07 Plan 08: useAsyncFieldValidation Summary

**Hook dedicado `useAsyncFieldValidation(name, fn, opt)` que reemplaza el path async nativo del motor de forms (asyncValidators/getAsyncErrors) con validacion server-backed segura: gate por shape-sync, debounce opcional, cancelacion via AbortController, y last-wins via contador de generacion.**

## Performance

- **Duration:** ~20 min
- **Started:** 2026-07-10T00:45:00Z
- **Completed:** 2026-07-10T01:05:39Z
- **Tasks:** 2
- **Files modified:** 2 (1 created + 1 modified)

## Accomplishments
- `useAsyncFieldValidation<T>(name, fn, opt)` implementado en `hooks/use-async-field-validation.ts` con el guard D-09 (`!control || !isShapeValid` → return sin disparar), debounce opcional via `setTimeout(opt.debounce ?? 0)`, cancelacion via `AbortController` en el cleanup del effect, y proteccion last-wins via `generationRef`.
- Errores lanzados/rechazados por `fn` se loguean con `Logger` (`forms/hooks/use-async-field-validation`) y NUNCA llegan a `control.setError` (mismo principio que Audit Finding 4 del motor nativo).
- Exportado desde `hooks/index.ts` (`export * from "./use-async-field-validation"`), disponible transitivamente desde el barrel raiz del modulo (`src/modules/forms/index.ts` ya hace `export * from "./hooks"`, D-03) sin necesidad de tocar ese archivo.

## Task Commits

Each task was committed atomically:

1. **Task 1: use-async-field-validation.ts (D-09)** - `b7b63d2` (feat)
2. **Task 2: Barrel wiring — hooks/index.ts y el barrel raiz del modulo** - `86c3986` (feat)

**Deviation commit:** `c00dbdf` (docs — deferred-items.md, out-of-scope tsc error)

**Plan metadata:** (this commit)

## Files Created/Modified
- `src/modules/forms/hooks/use-async-field-validation.ts` - Hook nuevo: `AsyncFieldValidatorFn<T>` type + `useAsyncFieldValidation<T>(name, fn, opt)`. Selector tolerante a `control` null via fake-store pattern (mismo idiom que `use-control-context.ts`); effect con gate `isShapeValid`, debounce, generation counter, AbortController, y cleanup.
- `src/modules/forms/hooks/index.ts` - Agregado `export * from "./use-async-field-validation"` junto a los demas hooks `use-change-*`.

## Decisions Made
- El selector de `value`/`isShapeValid` usa un `store` memoizado que cae a un fake-store (`getState: () => null, ...`) cuando `control` es null, replicando exactamente el patron ya establecido en `use-control-context.ts` en vez de inventar uno nuevo (consistencia de convencion).
- `fn` se invoca con `value as T` (no `T | null`) porque el llamador tipicamente ya filtro/valido la forma via el shape-sync antes de que el hook dispare (gate `isShapeValid`); el cast es explicito y documentado en la firma del tipo `AsyncFieldValidatorFn<T>`.

## Deviations from Plan

### Auto-fixed Issues

Ninguna — plan ejecutado tal como estaba escrito. Un hallazgo out-of-scope (no un auto-fix) se documento abajo.

---

**Total deviations:** 0 auto-fixed
**Impact on plan:** Ninguno. El hallazgo out-of-scope (ver Issues Encountered) no toca ningun archivo de este plan.

## Issues Encountered
- `bunx tsc --noEmit` reporta un unico error preexistente y no relacionado: `src/app/layout.tsx(38,56): error TS2304: Cannot find name 'LayoutProps'`. Es un tipo ambient de Next.js 16 generado en `.next/types/` en build/dev time; este worktree no tiene `.next/` (confirmado con `ls .next/types` → not found). Reproducido identicamente con `git stash` antes y despues de este plan (nuestro archivo nuevo es untracked, asi que el stash es no-op) — mismo error, misma linea, cero relacion con `src/modules/forms/hooks/use-async-field-validation.ts` ni con `hooks/index.ts`. Documentado en `.planning/phases/07-forms-form-fields/deferred-items.md` (out of scope, no arreglado, commit `c00dbdf`).
- `bun run scripts/check-foundations.ts` corre verde (todos los checks OK) — no afectado por este plan.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- `useAsyncFieldValidation` queda disponible desde `@/modules/forms` para cualquier plan/componente que necesite validacion server-backed (ej: email-taken en Phase 8 auth) sin repetir las race conditions del motor nativo.
- Sin bloqueos. El unico item pendiente (`LayoutProps` tsc error) es ambiental (falta `.next/types/`) y se resuelve solo corriendo `bun dev`/`bun build` una vez en esta rama — no requiere accion de este plan.

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-10*

## Self-Check: PASSED

- FOUND: `src/modules/forms/hooks/use-async-field-validation.ts`
- FOUND: `.planning/phases/07-forms-form-fields/07-08-SUMMARY.md`
- FOUND commit `b7b63d2` (Task 1)
- FOUND commit `86c3986` (Task 2)
- FOUND commit `c00dbdf` (deviation docs)
- FOUND commit `fb73ae4` (SUMMARY)
