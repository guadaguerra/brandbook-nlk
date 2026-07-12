---
phase: 07-forms-form-fields
plan: 12
subsystem: ui
tags: [zod, forms, typescript, validation, async-validation]

# Dependency graph
requires:
  - phase: 07-forms-form-fields (v1, 07-01..07-11)
    provides: "motor reactive-forms (control/object/array sobre Zustand) + zodSyncValidator + distillIssue"
provides:
  - "types/schema.ts eliminado -- Zod es el unico contrato de schema (D-26)"
  - "types de forms retipados a ZodType (control/object/array/common/index)"
  - "FormObjectFieldSchema/FormObjectSchema escape-hatch co-located en types/object.ts (D-03)"
  - "getFieldConfig(schema): deriva value/flags/validators/asyncValidators/debounceMs de un Zod schema unico (D-27/D-30/D-31)"
  - "zodAsyncValidator + getDefaultValue + FieldMeta/FieldConfig"
  - "red de seguridad D-29: auto-promocion de async no declarado con warning"
affects: [07-13, 07-14, 07-15, 07-16, 07-17, 07-18, 07-19]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Zod como contrato unico de configuracion por-campo (no ControlSchema/ObjectSchema custom)"
    - "getFieldConfig como unica funcion de derivacion de config de control desde un Zod schema"
    - "probe runtime ($ZodAsyncError) como deteccion de async, no introspeccion estructural"

key-files:
  created: []
  modified:
    - src/modules/forms/types/schema.ts (ELIMINADO)
    - src/modules/forms/types/common.ts
    - src/modules/forms/types/control.ts
    - src/modules/forms/types/object.ts
    - src/modules/forms/types/array.ts
    - src/modules/forms/types/index.ts
    - src/modules/forms/functions/zod-adapter.ts

key-decisions:
  - "Probe de deteccion async extendido con sentinels primitivos (Rule 1): el probe null-only del plan no alcanza checks async type-gated en schemas sin .default()"
  - "Introspeccion estructural descartada: superRefine(async) oculta su fn, solo el probe runtime detecta refine/superRefine/pipe uniformemente"

patterns-established:
  - "Zod schema unico como fuente de value + flags + validators + debounce por-campo"
  - "$ZodAsyncError swallow -> null en sync (sin veredicto), async valida"

requirements-completed: [FORM-01, FORM-02, FORM-04]

# Metrics
duration: ~20min
completed: 2026-07-11
---

# Phase 7 Plan 12: Zod-native type contract + async adapter Summary

**types/schema.ts eliminado y `functions/zod-adapter.ts` extendido con `getFieldConfig`/`zodAsyncValidator`/`getDefaultValue` + red de seguridad D-29 que auto-promueve schemas async no declarados via probe runtime de `$ZodAsyncError`.**

## Performance

- **Duration:** ~20 min
- **Started:** 2026-07-11T~14:55Z
- **Completed:** 2026-07-11T15:15Z
- **Tasks:** 2
- **Files modified:** 7 (6 modified + 1 deleted)

## Accomplishments
- `types/schema.ts` borrado: `ControlSchema`/`ObjectSchema`/`ArraySchema`/`Infer*` muertos, cero backward-compat (D-26).
- Capa de tipos de forms retipada a `ZodType` (control/object/array) + escape-hatch `FormObjectFieldSchema`/`FormObjectSchema` co-located en `types/object.ts` (D-03).
- `common.ts`: `ParseFn` eliminado (D-31); `DebounceFn`/`DebounceMapFn` reciben `delay` explicito por-campo (D-29).
- `getFieldConfig` como unica funcion de derivacion de config de control desde un Zod schema (value/flags/validators/asyncValidators/debounceMs).
- `zodSyncValidator` endurecido contra `$ZodAsyncError` (swallow -> null, D-28); `zodAsyncValidator` nuevo; `getDefaultValue` (D-30).
- Red de seguridad D-29: schema async no declarado se auto-promueve (debounce 300ms) y loguea warning.

## Task Commits

1. **Task 1: Eliminar types/schema.ts y retipar control/object/array/common/index a Zod** - `ef3c64b` (refactor)
2. **Task 2: functions/zod-adapter.ts -- getFieldConfig + zodAsyncValidator + red de seguridad D-29** - `ebae68a` (feat)

**Plan metadata:** (final docs commit)

## Files Created/Modified
- `src/modules/forms/types/schema.ts` - ELIMINADO (D-26)
- `src/modules/forms/types/common.ts` - `ParseFn` removido; `DebounceFn`/`DebounceMapFn` con `delay`
- `src/modules/forms/types/control.ts` - `schema: ZodType<T>`; `parse` removido, `debounceMs` agregado; `reset(schema?: ZodType<T>)`
- `src/modules/forms/types/object.ts` - `FormObjectFieldSchema`/`FormObjectSchema` co-located; `add`/`schema` retipados
- `src/modules/forms/types/array.ts` - `schema: ZodType<T>`; `push`/`unshift`/`insert`/`replace` reciben valores; `pushValue` fusionado
- `src/modules/forms/types/index.ts` - quitado `export * from "./schema"`
- `src/modules/forms/functions/zod-adapter.ts` - `getFieldConfig`/`zodAsyncValidator`/`getDefaultValue`/`FieldMeta`/`FieldConfig` + red de seguridad D-29

## Decisions Made
- **Sentinels en el probe async (ver Deviations).** El resto siguio el plan al pie.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Probe de deteccion async extendido con sentinels primitivos**
- **Found during:** Task 2 (getFieldConfig / red de seguridad D-29)
- **Issue:** El plan describe la red de seguridad D-29 probando `schema.safeParse(value)` con el valor YA DERIVADO (default o `null`) y afirma en la nota de diseño que ese valor "es type-valido y SI dispara `$ZodAsyncError`". Es incorrecto para schemas sin `.default()`: el valor derivado es `null`, que falla el chequeo de TIPO base de Zod (ej. `null` sobre `z.string()`) ANTES de alcanzar el check async, por lo que `$ZodAsyncError` nunca se dispara. El criterio de aceptacion 6 (`getFieldConfig(z.string().refine(async () => true, "x"))` sin default debe producir `asyncValidators.length === 1`) fallaba (daba 0).
- **Fix:** Se introdujo `probeIsAsync(schema, derivedValue)` que prueba `[derivedValue, "", 0, false]` (el derivado primero, per plan/threat-model; luego sentinels primitivos type-representativos). Zod difiere el check async ANTES de correr el cuerpo del validador, asi que los sentinels no disparan side effects (coherente con T-07-21). Se verifico por spike que la introspeccion estructural NO es alternativa: `superRefine(async)` no expone su `fn` (aparece `undefined`) y solo el probe runtime detecta `refine`/`superRefine`/`pipe`/`min+refine` de forma uniforme.
- **Files modified:** src/modules/forms/functions/zod-adapter.ts
- **Verification:** Probe runtime con `bun`: los 8 criterios de aceptacion pasan (incluido el 6, con warning logueado); un schema sync puro queda `asyncValidators.length === 0`.
- **Committed in:** ebae68a (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** El fix es necesario para satisfacer el criterio de aceptacion 6 del propio plan; preserva la intencion (probe runtime como mecanismo, valor derivado primero) y solo agrega el fallback de sentinels. Sin scope creep.

## Issues Encountered
- Los consumidores downstream de `forms/` (`contexts/`, `components/`, `functions/`, `hooks/` + un componente de showcase dev) rompen con el nuevo contrato de tipos: `bunx tsc --noEmit` reporta 29 errores, TODOS en esos consumidores, ninguno en los archivos de este plan. Es lo esperado por la naturaleza interface-first de esta Wave 1 -- las waves 07-13..07-19 rewirean el motor/hooks/componentes. Verificado que cero errores se originan en `types/*` o `zod-adapter.ts`.
- `bun run scripts/check-foundations.ts` puede fallar aqui (invariantes v1 referencian firmas viejas de `createObject`/`zodSyncValidator`); se corrige en 07-19.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- El contrato Zod-nativo esta listo: las waves siguientes construyen el motor (contexts/control|object|array), las funciones y los hooks consumiendo `getFieldConfig` como unica derivacion de config por-campo.
- Blocker esperado y planificado: 29 errores tsc en consumidores downstream, resueltos progresivamente hasta 07-19.

## Self-Check: PASSED

- `types/schema.ts` confirmado eliminado; los 6 archivos restantes + zod-adapter.ts + SUMMARY.md existen en disco.
- Commits `ef3c64b` (Task 1) y `ebae68a` (Task 2) verificados en git log.

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-11*
