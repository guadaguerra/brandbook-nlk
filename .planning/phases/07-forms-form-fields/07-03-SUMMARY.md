---
phase: 07-forms-form-fields
plan: 03
subsystem: forms
tags: [react-19, react-compiler, zustand, hooks, react-hooks-refs]

# Dependency graph
requires:
  - phase: 07-forms-form-fields
    provides: "07-01 estableció types/common.ts con DebounceFn/DebounceMapFn y el resto de tipos del engine"
provides:
  - "markAllAsTouched() corregido en contexts/object.ts (propaga touched, no untouched, a sub-objetos/arrays anidados)"
  - "hooks/use-debounce.ts: useDebounce/useDebounceMap inline, reemplazo completo de @wolfden-ui/system"
  - "use-form-control.ts, use-form-object.ts, use-form-array.ts migrados a useState lazy-init (sin useRef + lectura durante render)"
  - "use-control-context.ts: useMemo con deps [context, name] correctas, getControlByPath exportado"
affects: ["07-09 (rewrite de components/form.tsx, depende de markAllAsTouched y de getControlByPath exportado)"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "useState(() => createX(...)) lazy-init para stores Zustand creados por hooks raiz (mismo patron que ToastProvider), reemplazando useRef + lectura/mutacion durante render"
    - "useDebounce/useDebounceMap inline en el modulo forms (D-20): useRef solo para guardar timer id(s), nunca leido durante render; cleanup en useEffect"

key-files:
  created:
    - src/modules/forms/hooks/use-debounce.ts
  modified:
    - src/modules/forms/contexts/object.ts
    - src/modules/forms/hooks/use-form-control.ts
    - src/modules/forms/hooks/use-form-object.ts
    - src/modules/forms/hooks/use-form-array.ts
    - src/modules/forms/hooks/use-control-context.ts

key-decisions:
  - "use-form-control.ts: createdControl se evalua siempre via useState(() => ...) incluso cuando termina usandose opt.control o contextControl (precedencia opt.control ?? contextControl ?? createdControl) -- mismo costo que la version anterior (que tambien creaba condicionalmente pero con logica de useRef mas fragil); se prioriza el patron mas simple y compliant con react-hooks/refs"
  - "useState() sin type argument explicito en los 3 hooks raiz para que el grep de verificacion 'useState(() =>' matchee exactamente y para preservar inferencia de tipos via overloads de createControl/createObject/createArray (igual que el patron de ToastProvider)"

requirements-completed: [FORM-01, FORM-02, FORM-04]

# Metrics
duration: 20min
completed: 2026-07-10
---

# Phase 07 Plan 03: Fix critico markAllAsTouched + migracion useState lazy-init Summary

**Corregido el bug critico de auditoria que rompia el submit-gate para formularios anidados, y migrados los 3 hooks raiz del motor de forms a `useState` lazy-init eliminando el patron `useRef` prohibido por React 19 + React Compiler (`react-hooks/refs`).**

## Performance

- **Duration:** ~20 min
- **Completed:** 2026-07-10T00:38:08Z
- **Tasks:** 3/3 completadas
- **Files modified:** 5 modificados, 1 creado

## Accomplishments

- Bug critico de Finding 9 corregido: `markAllAsTouched()` en `contexts/object.ts` ahora invoca `state.markAllAsTouched()` (no `markAllAsUntouched()`) en la rama de sub-objetos/arrays anidados -- sin este fix, formularios con composicion anidada (direcciones, items, etc.) nunca mostraban errores de validacion en sub-campos tras un submit fallido.
- `hooks/use-debounce.ts` nuevo: `useDebounce`/`useDebounceMap` inline, implementados con `useRef` (solo para guardar timer id(s), nunca leido durante render) + cleanup en `useEffect`. Reemplaza completamente la dependencia rota a `@wolfden-ui/system`.
- Los 3 hooks raiz (`use-form-control.ts`, `use-form-object.ts`, `use-form-array.ts`) migrados de `useRef` + lectura/mutacion condicional durante render (prohibido por React 19 + React Compiler, regla `react-hooks/refs`) a `useState(() => ...)` lazy-init -- mismo patron ya establecido en `ToastProvider`.
- `use-control-context.ts`: `useMemo` con deps `[context]` corregido a `[context, name]` (Finding 11) -- antes, si `name` cambiaba de `""` a un valor real en un render posterior con el mismo `context`, el memo devolvia el fake store nulo indefinidamente. `getControlByPath` ahora exportado para que el plan 07-09 (rewrite de `components/form.tsx`) pueda importarlo para el bridge de distribucion de errores server-side.

## Task Commits

Cada task fue commiteado atomicamente:

1. **Task 1: contexts/object.ts -- fix critico markAllAsTouched en objetos anidados (Finding 9)** - `8f30eb7` (fix)
2. **Task 2: use-debounce.ts inline + migracion useState lazy-init en los 3 hooks raiz (Finding 10, D-20)** - `e53f2e4` (fix)
3. **Task 3: use-control-context.ts -- fix useMemo deps (Finding 11) y export de getControlByPath** - `3e8c259` (fix)

_Nota: plan `type="execute"` (no TDD) -- 1 commit por task, sin fases RED/GREEN separadas._

## Files Created/Modified

- `src/modules/forms/contexts/object.ts` - `markAllAsTouched` corrige la rama else (sub-objeto/array anidado) para invocar `markAllAsTouched()` en vez de `markAllAsUntouched()`
- `src/modules/forms/hooks/use-debounce.ts` (nuevo) - `useDebounce`/`useDebounceMap` inline con firma `DebounceFn`/`DebounceMapFn` de `types/common.ts`
- `src/modules/forms/hooks/use-form-control.ts` - rama de creacion nueva migrada a `useState(() => createControl(...))`; precedencia `opt.control ?? contextControl ?? createdControl` preservada; import de debounce cambiado a `./use-debounce`
- `src/modules/forms/hooks/use-form-object.ts` - store creado siempre via `useState(() => createObject(...))`; import de `useDebounceMap` cambiado a `./use-debounce`; import type `FormObjectStore` removido (ya no usado)
- `src/modules/forms/hooks/use-form-array.ts` - store creado siempre via `useState(() => createArray(...))`; removida la llamada dead-code `formArrayRef.current!.getState()`; import de `useDebounceMap` cambiado a `./use-debounce`; import type `FormArrayStore` removido (ya no usado)
- `src/modules/forms/hooks/use-control-context.ts` - `useMemo` deps `[context, name]`; `getControlByPath` exportado

## Decisions Made

- **`use-form-control.ts` -- `createdControl` siempre evaluado:** el `useState(() => createControl(...))` se ejecuta una sola vez en su render inicial independientemente de si el hook termina usando `opt.control` o `contextControl` externos. Esto es aceptable porque el codigo previo tambien evaluaba `createControl` de forma condicional con logica de `useRef` mas fragil (y rota bajo React Compiler); el nuevo patron es mas simple y explicito sin costo adicional relevante -- documentado explicitamente en el plan (Task 2, accion).
- **Sin type argument explicito en `useState(() => createX(...))`:** se dejo que TypeScript infiera el tipo del store desde los overloads de `createControl<T,P>`/`createObject<T,P>`/`createArray<T>` (mismo patron que `ToastProvider`). Esto tambien permite que el grep de verificacion del plan (`grep -c "useState(() =>"`) matchee literalmente sin el ruido de `<Tipo>` entre `useState` y `(() =>`.
- **Import types `FormObjectStore`/`FormArrayStore` removidos** de `use-form-object.ts`/`use-form-array.ts` tras dejar de anotar explicitamente el tipo del `useState` -- limpieza minima para evitar imports no usados (`@typescript-eslint/no-unused-vars` implicito via eslint-config-next).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Eliminada llamada dead-code `formArrayRef.current!.getState()` en use-form-array.ts**
- **Found during:** Task 2
- **Issue:** El codigo original tenia una linea `formArrayRef.current!.getState()` sin asignacion ni efecto (llamada descartada), justo antes del `useStore`. Al migrar la creacion del store a `useState`, esta linea ya no tiene sentido (no hay `.current` que leer) y era un no-op inofensivo en el codigo original.
- **Fix:** Removida al reescribir el hook. No afecta comportamiento (la linea original tampoco tenia efecto observable).
- **Files modified:** `src/modules/forms/hooks/use-form-array.ts`
- **Verification:** `bunx tsc --noEmit` sin errores nuevos en el archivo; `bun run scripts/check-foundations.ts` sigue verde.
- **Committed in:** `e53f2e4` (parte del commit de Task 2)

---

**Total deviations:** 1 auto-fixed (1 bug/limpieza trivial)
**Impact on plan:** Ninguno relevante -- limpieza de dead-code incidental a la migracion del patron useRef -> useState, sin cambio de comportamiento.

## Issues Encountered

- El grep de verificacion del plan (`useState(() =>`) inicialmente no matcheaba porque se habia anotado el tipo explicito del `useState` (`useState<ControlStore<T>>(() => ...)`), lo que inserta el generic entre `useState` y `(() =>`. Se removieron los type arguments explicitos dejando que TypeScript infiera el tipo desde los overloads de `createControl`/`createObject`/`createArray` (mismo patron ya usado en `ToastProvider` con `useState(() => createToastManager())`). Sin impacto en type-safety: los overloads siguen resolviendo el tipo correcto.
- El `Edit` tool fallo al reemplazar `}, [context])` -> `}, [context, name])` en `use-control-context.ts` por una discrepancia de whitespace no visible entre el string proporcionado y el contenido real del archivo (linea en blanco previa dentro del bloque `useMemo`). Se resolvio con un script Python puntual que hizo el reemplazo por conteo exacto de ocurrencias (`content.count(old) == 1`), verificado luego con `grep -n`.

## User Setup Required

None - no se requiere configuracion externa.

## Next Phase Readiness

- El fix critico de `markAllAsTouched` desbloquea el submit-gate rediseñado del plan 07-09 -- los formularios con sub-objetos/arrays anidados ahora marcaran correctamente esos sub-controles como touched tras un submit fallido, permitiendo que los errores aparezcan.
- `getControlByPath` exportado y listo para el bridge de distribucion de errores server-side que el plan 07-09 va a construir en el rewrite de `components/form.tsx`.
- Los 3 hooks raiz del motor de forms ya no dependen de `@wolfden-ui/system` (paquete inexistente que rompia `tsc --noEmit` y `bun lint` antes de este plan) y son compliant con `react-hooks/refs` bajo React Compiler.
- Quedan 7 errores de TypeScript preexistentes fuera del scope de este plan (`src/app/layout.tsx` `LayoutProps`, `src/modules/forms/components/input.tsx` modulo `imask` faltante + incompatibilidad de tipos, `use-change-error.ts`/`use-change-status.ts`/`use-change-value.ts` incompatibilidades de union types) -- no tocados porque no son causados por los cambios de este plan (scope boundary). Tambien quedan 7 errores de lint preexistentes (`no-explicit-any` / `no-wrapper-object-types`) en los archivos tocados, todos preexistentes a los defaults `<T = any>` y al tipo `Object` del schema, fuera del scope explicito de las tasks (el plan indica no tocar esas partes).

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-10*

## Self-Check: PASSED

All created/modified files verified to exist on disk; all 4 commit hashes (`8f30eb7`, `e53f2e4`, `3e8c259`, `616f7f6`) verified present in `git log --oneline --all`.
