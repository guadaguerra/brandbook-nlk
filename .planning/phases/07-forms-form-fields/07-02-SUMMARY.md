---
phase: 07-forms-form-fields
plan: 02
subsystem: forms
tags: [zustand, forms, audit-fixes, equals, race-condition, information-disclosure]

# Dependency graph
requires:
  - phase: 07-forms-form-fields
    provides: "07-01 dejo src/modules/forms/ renombrado a la convencion del template (types/, components/) e imask instalado; base sobre la que corren estos fixes"
provides:
  - "equals() con casos explicitos para File, FileList, Set, Map (igualdad estructural real, no solo Array/Date/objeto plano)"
  - "setValue()/reset()/asyncValidate() con deep-compare via equals() en vez de === por referencia"
  - "Proteccion last-wins en el path async nativo de control.ts (3 sitios: setValue, reset, asyncValidate) via guard de equals(get().value, value) antes de aplicar el resultado"
  - "getAsyncErrors nunca deja un Error crudo en el state visible -- catch loguea con Logger y devuelve {async_error:true} generico"
  - "getObjectControl/getArrayControl avisan (console.warn) cuando se reusa un control-store ya adjunto a un parent distinto"
affects: [07-03, 07-04, "cualquier plan futuro que consuma functions/control.ts, functions/equals.ts, functions/object.ts, functions/array.ts"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "equals() extendido con ramas explicitas instanceof antes de la rama generica de objeto -- necesario porque File/FileList/Set/Map no exponen sus datos via Object.keys()"
    - "Guard de generacion sin contador explicito: comparar get().value contra el value capturado al momento de disparar la validacion async, via equals(), para descartar resultados stale (last-wins)"
    - "Warning dev-time via console.warn directo (no Logger) para el aliasing de control-stores -- mismo criterio documentado en AGENTS.md para handlers de onLog/onReport, no bloquea el flujo"

key-files:
  created: []
  modified:
    - "src/modules/forms/functions/equals.ts"
    - "src/modules/forms/functions/control.ts"
    - "src/modules/forms/functions/object.ts"
    - "src/modules/forms/functions/array.ts"

key-decisions:
  - "El guard last-wins usa equals(get().value, value) en vez de un contador de generacion por-invocacion (mas simple, sin estado nuevo en el store, y suficiente porque el unico caso relevante es 'el value cambio mientras la promesa estaba en vuelo')"
  - "El aliasing de stores reusados entre objetos/arrays padre distintos se trata como anti-patron documentado con warning, no como bug a bloquear (threat T-07-04, disposition: accept) -- coherente con RESEARCH.md"

patterns-established:
  - "getAsyncErrors nunca serializa el Error crudo en el resultado -- shape generico {async_error:true} + logger.error server-side (T-07-03, disposition: mitigate)"

requirements-completed: [FORM-01, FORM-02]

# Metrics
duration: ~7min
completed: 2026-07-10
---

# Phase 07 Plan 02: Auditoria del motor reactivo (functions/) Summary

**Los 5 hallazgos de auditoria del motor Zustand de forms quedan corregidos: `equals()` reconoce File/FileList/Set/Map por contenido, `setValue`/`reset`/`asyncValidate` usan deep-compare y descartan resultados async obsoletos (last-wins), y `getAsyncErrors` nunca deja un `Error` crudo en el state visible al UI.**

## Performance

- **Duration:** ~7 min
- **Started:** 2026-07-10T00:29:00Z (aprox, primer read de archivos)
- **Completed:** 2026-07-10T00:36:14Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments
- `equals()` ya no compara File/FileList/Set/Map como "iguales" por defecto (Finding 6) -- ahora compara name/size/lastModified para File, longitud+contenido para FileList, presencia de elementos para Set, y pares key/value para Map.
- `setValue` usa `equals(oldValue, value)` en vez de `===`, asi que un `Date` con el mismo valor pero distinta referencia ya no dispara re-validacion innecesaria (Finding 2).
- Los 3 sitios donde `control.ts` dispara un validador async nativo (`setValue`, `reset`, `asyncValidate`) ahora descartan el resultado si el `value` del control cambio mientras la promesa estaba en vuelo -- previene que una respuesta vieja pise el estado mas reciente (Finding 3, race condition / last-wins).
- `getAsyncErrors` ya no expone el objeto `Error` crudo (stack/mensaje interno) en el state que puede llegar a la UI -- el catch loguea el error real via `Logger` (`new Logger("forms/functions/control")`) y devuelve `{ async_error: true }` (Finding 4, information disclosure mitigada -- threat T-07-03).
- `getObjectControl`/`getArrayControl` avisan con `console.warn` cuando un control-store ya montado en otro objeto/array padre se reusa en un padre distinto, documentando el anti-patron sin bloquear el flujo existente (Finding 5, threat T-07-04, disposition accept).

## Task Commits

Each task was committed atomically:

1. **Task 1: equals.ts -- casos explicitos para File, FileList, Set, Map (Finding 6)** - `a3241df` (fix)
2. **Task 2: control.ts -- equals en setValue, cancelacion last-wins en async nativo, error-leak fix** - `ffc08da` (fix)
3. **Task 3: object.ts y array.ts -- guard de aliasing en stores reusados (Finding 5)** - `509ad84` (fix)

**Plan metadata:** (pending final commit -- orchestrator merges wave)

_Note: no hubo tasks TDD en este plan (todas `tdd="false"`)._

## Files Created/Modified
- `src/modules/forms/functions/equals.ts` - Ramas explicitas `instanceof File/FileList/Set/Map` antes de la rama generica de objeto; `EqualTypes` extendido con los 4 tipos nuevos.
- `src/modules/forms/functions/control.ts` - Import de `equals` y `Logger`; `setValue` usa `equals()` en el chequeo de no-op; los 3 sitios `getAsyncErrors(...).then(set)` (setValue, reset) y el `await getAsyncErrors(...)` (asyncValidate) aplican un guard `equals(get().value, value)` antes de `set(result)`/`resolve`; `getAsyncErrors` catch loguea via `logger.error` y devuelve `{ async_error: true }` en vez de `{ async: true, data: error }`.
- `src/modules/forms/functions/object.ts` - `getObjectControl` lee `control.getState()` antes de `setState({ name: path, parent })` y emite `console.warn` si `current.parent` existe y difiere del nuevo `parent`.
- `src/modules/forms/functions/array.ts` - Mismo guard que object.ts en `getArrayControl` (`name: index` en vez de `name: path`).

## Decisions Made
- Guard last-wins implementado con `equals(get().value, value)` en vez de un contador de generacion explicito por invocacion -- el plan permitia ambos approaches y el comparativo por valor es mas simple, no requiere estado nuevo en el store, y cubre el caso real (value cambio mientras la promesa async esta en vuelo). Nota: en `setValue`/`reset` se extrajo un helper local `applyResult` para no duplicar el guard entre la rama `debounce` y la rama sin debounce.
- El warning de aliasing (Finding 5) se mantiene como `console.warn` directo (no `Logger`), siguiendo el mismo criterio documentado en `AGENTS.md` para avisos dev-time fuera del flujo normal -- el propio plan lo especifica explicitamente como excepcion permitida.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

`bunx tsc --noEmit` reporta errores preexistentes en `src/modules/forms/` (`use-change-value.ts`, `use-change-error.ts`, `use-change-status.ts`, `use-form-array.ts`, `use-form-control.ts`, `use-form-object.ts`, `components/input.tsx`) y en `src/app/layout.tsx` (`LayoutProps`). Ninguno de estos archivos fue tocado por este plan ni pertenece a `functions/{equals,control,object,array}.ts`. Ya estaban documentados como esperados/diferidos en `07-01-SUMMARY.md` (dependencia `@wolfden-ui/system` inexistente en `use-form-*.ts`, y errores de tipos preexistentes en `use-change-*.ts`/`input.tsx`, explicitamente diferidos al plan 07-03). Fuera de scope de este plan -- no se tocaron.

`bun run scripts/check-foundations.ts` corre en verde despues de cada task (sin regresiones en Phase 1-5).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Los 5 hallazgos de auditoria (D-25) sobre `functions/` quedan resueltos, dejando el motor reactivo listo para que el plan 07-03 (o el que corresponda segun el mapa de fases) construya la capa Zod encima sin heredar los bugs de igualdad, race conditions, o leak de errores detectados en la auditoria. La arquitectura del motor (Zustand vanilla por control, shape generico de `ValidatorError`) se mantuvo intacta, tal como exigia el plan.

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-10*

## Self-Check: PASSED

- FOUND: src/modules/forms/functions/equals.ts
- FOUND: src/modules/forms/functions/control.ts
- FOUND: src/modules/forms/functions/object.ts
- FOUND: src/modules/forms/functions/array.ts
- FOUND: .planning/phases/07-forms-form-fields/07-02-SUMMARY.md
- FOUND commit: a3241df
- FOUND commit: ffc08da
- FOUND commit: 509ad84
- FOUND commit: a381fae
