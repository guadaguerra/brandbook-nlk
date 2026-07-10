---
phase: 07-forms-form-fields
plan: 10
subsystem: docs
tags: [zod, zustand, next-intl, forms, roadmap, agents-md]

# Dependency graph
requires:
  - phase: 07-forms-form-fields (waves 1-3, plans 07-01..07-09)
    provides: motor de forms refinado (Zod-backing, bridge server->campo, useAsyncFieldValidation, audit fixes)
provides:
  - "Sección `### Forms (Zustand reactivo + Zod)` completa en AGENTS.md con API real y D-refs"
  - "ROADMAP.md Phase 7 con Goal/Success Criteria reescritos a la API real (useFormObject/useFormControl/<Form>/<FieldError>)"
  - "Phase 13: Form Fields Styling (UI-de-Forms) nueva en ROADMAP.md, cargando UI-03/UI-04"
  - "REQUIREMENTS.md traceability actualizada: UI-03/UI-04 -> Phase 13"
  - "Namespace forms.* (11 claves) en locales/en.json y locales/es.json"
  - "4 invariantes de auditoría Wave 0 (equals File/Date, distillIssue, zodSyncValidator, markAllAsTouched anidado) en scripts/check-foundations.ts"
affects: [07-11-showcase-demo, phase-13-form-fields-styling]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Documentación de módulos por sección dedicada en AGENTS.md (mismo molde que Theming/UI Primitives/Adapters/Observability)"
    - "ROADMAP.md Goal/Success Criteria describen el código real, nunca una API imaginada — el planner corrige el roadmap en vez de forzar el código a coincidir (D-01)"

key-files:
  created: []
  modified:
    - AGENTS.md
    - .planning/ROADMAP.md
    - .planning/REQUIREMENTS.md
    - src/modules/intl/locales/en.json
    - src/modules/intl/locales/es.json
    - scripts/check-foundations.ts

key-decisions:
  - "AGENTS.md documenta la API real de forms (useFormObject/useFormControl/useFormArray/<Form>/<FieldError>/useAsyncFieldValidation) y deja explícito que createFormStore/FormProvider/useFormField del ROADMAP original nunca existieron (D-01)"
  - "El barrel @/modules/forms también re-exporta createObject/createControl/createArray (contexts) para composición avanzada de sub-formularios anidados -- documentado como API secundaria, no promovida (D-03 matizado contra el código real)"
  - "UI-03/UI-04 movidos de Phase 7 a una nueva Phase 13: Form Fields Styling (UI-de-Forms); Phase 7 queda marcada como entrega funcional/headless (D-18)"
  - "check-foundations.ts cubre los 4 invariantes Wave-0 automatizables; el de markAllAsTouched anidado SÍ fue viable fuera de React usando createObject directamente (no requirió degradarse a checklist manual)"

requirements-completed: [FORM-01, FORM-02, FORM-03, FORM-04, UI-03, UI-04]

# Metrics
duration: 25min
completed: 2026-07-09
---

# Phase 7 Plan 10: Documentación Forms + corrección de ROADMAP Summary

**AGENTS.md gana una sección Forms completa con la API real (useFormObject/useFormControl/`<Form>`/`<FieldError>`/useAsyncFieldValidation), el ROADMAP se corrige para dejar de describir la API imaginada, UI-03/UI-04 migran a una Phase 13 nueva, y check-foundations.ts automatiza los 4 invariantes centrales del audit de Phase 7.**

## Performance

- **Duration:** ~25 min
- **Started:** 2026-07-09T22:10:00-03:00 (aprox., hora local del entorno)
- **Completed:** 2026-07-09T22:16:00-03:00 (aprox.)
- **Tasks:** 3/3
- **Files modified:** 6

## Accomplishments

- `### Forms (Zustand reactivo + Zod)` documentada en `AGENTS.md` con 8 subsecciones (API real, superficie del barrel, motor conservado, compliance D-19, validación, bridge server-error, validación async, file validation, payload, lifecycle post-submit) y una lista de anti-patterns, referenciando D-01/D-02/D-03/D-05/D-06/D-07/D-08/D-09/D-10/D-11/D-12/D-13/D-16/D-17/D-18/D-19/D-21/D-22/D-23.
- `ROADMAP.md` Phase 7 Goal + los 5 Success Criteria reescritos con la API real (`useFormObject`, `<Form schema store action>`, `<FieldError name />`, `useFormControl` vía contexto), sin ninguna mención de `createFormStore`/`FormProvider`/`useFormField` como API vigente.
- Nueva `### Phase 13: Form Fields Styling (UI-de-Forms)` en `ROADMAP.md` (Goal/Depends on/Requirements/Plans) + fila en la tabla `## Progress`; `UI-03`/`UI-04` removidos de los Requirements de Phase 7.
- `REQUIREMENTS.md` tabla de Traceability actualizada: `UI-03`/`UI-04` apuntan a `Phase 13` con nota "functional wiring delivered Phase 7 per D-18".
- Namespace `forms` (11 claves: `required`, `min_length`, `max_length`, `min`, `max`, `invalid_type`, `async_error`, `file.max_size`, `file.type`, `file.extension`, `demo.email_taken`) agregado a `en.json` y `es.json`, cubriendo todas las claves `forms.*` referenciadas por `zod-adapter.ts`/`distill-issue.ts`/`file-schema.ts`/`functions/control.ts`.
- `scripts/check-foundations.ts` extendido con los 4 invariantes Wave-0 de `07-RESEARCH.md` §Validation Architecture: `equals()` File/Date, `distillIssue()` too_small/too_big, `zodSyncValidator()`, y `markAllAsTouched()` propagando correctamente a un `FormObjectControl` anidado (regression de Finding 9).

## Task Commits

Cada task se commiteó atómicamente:

1. **Task 1: AGENTS.md — sección Forms completa (D-24)** - `3616ed5` (docs)
2. **Task 2: ROADMAP.md — reescribir Phase 7 (D-01), mover UI-03/UI-04 a Phase 13 (D-18), actualizar REQUIREMENTS.md** - `1d75157` (docs)
3. **Task 3: i18n forms.* + check-foundations.ts invariantes Wave 0** - `3835a75` (feat)

_Nota: sin plan metadata commit separado — este SUMMARY + el commit final de docs/estado los hace el orquestador según las instrucciones de ejecución secuencial._

## Files Created/Modified

- `AGENTS.md` — nueva sección `### Forms (Zustand reactivo + Zod)` entre "UI Primitives" y "Adapters".
- `.planning/ROADMAP.md` — Phase 7 Goal/Success Criteria/Requirements reescritos; nueva Phase 13 + fila de Progress.
- `.planning/REQUIREMENTS.md` — traceability de UI-03/UI-04 apuntando a Phase 13.
- `src/modules/intl/locales/en.json` — namespace `forms` (11 claves).
- `src/modules/intl/locales/es.json` — namespace `forms` (11 claves, traducción es-AR/es neutro).
- `scripts/check-foundations.ts` — 4 imports nuevos (`createObject`, `equals`, `distillIssue`, `zodSyncValidator`) + bloque de invariantes Phase 7 + assert de claves i18n `forms.*`.

## Decisions Made

- **Barrel `@/modules/forms` re-exporta `createObject`/`createControl`/`createArray`:** el código real (`index.ts` → `export * from "./contexts"`) expone estas funciones de composición además de los hooks/componentes. Documenté esto explícitamente en AGENTS.md como API secundaria para sub-formularios anidados (no la superficie primaria recomendada), en vez de omitirlo — D-01 manda "gana el código real" y omitir esto hubiera dejado la documentación incompleta frente a lo que un `import` real permite.
- **Invariante de `markAllAsTouched` anidado SÍ automatizable fuera de React:** el plan dejaba abierta la posibilidad de degradarlo a checklist manual si requería renderizado React. `createObject` es una función pura (no un hook) exportada desde `contexts/object.ts` y re-exportada por el barrel, así que pude construir un objeto raíz con un sub-objeto anidado (`createObject<{street:string}>` pasado como field de otro `createObject`) fuera de cualquier componente y verificar `isAllTouched` directamente — cubre la regression de Finding 9 con el mismo rigor que un test Vitest lo haría en Phase 10.
- **`fileSchema`/`zodSyncValidator`/`distillIssue` no se re-exportan como top-level en `check-foundations.ts` desde el barrel `@/modules/forms`** — se importaron desde sus rutas profundas (`functions/equals`, `functions/distill-issue`, `functions/zod-adapter`) tal como indica el plan, porque el barrel no los expone (solo expone `Parsers` y `fileSchema` como funciones sueltas fuera de hooks/componentes/types).

## Deviations from Plan

None - plan ejecutado tal como estaba escrito. Las 11 claves i18n, los 4 invariantes Wave-0, y la reescritura de ROADMAP/REQUIREMENTS coinciden exactamente con lo especificado en `07-10-PLAN.md`.

## Issues Encountered

None. El código de `src/modules/forms/` (waves 1-3 previas) ya tenía el bug de Finding 9 corregido (`markAllAsTouched` llama correctamente a `state.markAllAsTouched()` en la rama de sub-controles compuestos), así que el invariante nuevo pasó en verde en el primer intento sin necesitar tocar `functions/object.ts`.

**Nota fuera de scope (no corregida, documentada para awareness):** `bunx eslint src/modules/forms` reporta ~168 errores preexistentes de `@typescript-eslint/no-explicit-any` y `no-wrapper-object-types` en `src/modules/forms/types/*.ts` y `hooks/use-form-object.ts` — código de waves anteriores (07-01..07-09), no tocado por este plan (Task 3 solo modificó `scripts/check-foundations.ts` + los dos catálogos i18n). Por la regla de scope boundary del executor, esto NO se corrigió acá; queda como candidato para un futuro pase de higiene de tipos si el dueño lo pide explícitamente. `scripts/check-foundations.ts` está en el ignore-list de ESLint (`eslint.config.mjs` — carpeta `scripts/`), por lo que las adiciones de esta plan no generan lint nuevo.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 07-11 (dev showcase demo, Wave 5, con checkpoint) puede arrancar: la documentación de referencia (AGENTS.md §Forms) y las claves i18n `forms.demo.email_taken` que el showcase necesita ya existen.
- Phase 13 (Form Fields Styling) queda declarada en el ROADMAP con sus Requirements (UI-03/UI-04) y dependencias (Phase 6 + Phase 7) — lista para ser planificada cuando el dueño la priorice; no bloquea nada del resto de Phase 7.
- `bun run check:foundations` y `bunx tsc --noEmit` verdes de punta a punta tras los 3 tasks.

## Self-Check: PASSED

All modified files verified present on disk (`AGENTS.md`, `.planning/ROADMAP.md`, `.planning/REQUIREMENTS.md`, `src/modules/intl/locales/{en,es}.json`, `scripts/check-foundations.ts`, this SUMMARY.md). All 4 commits verified present in `git log` (`3616ed5`, `1d75157`, `3835a75`, `54598f8`). `bunx tsc --noEmit` and `bun run check:foundations` both green post-execution.

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-09*
