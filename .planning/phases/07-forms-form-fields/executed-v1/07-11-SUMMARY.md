---
phase: 07-forms-form-fields
plan: 11
subsystem: ui
tags: [zod, react19, forms, showcase, useFormObject, useAsyncFieldValidation]

# Dependency graph
requires:
  - phase: 07-forms-form-fields
    provides: "useFormObject/useFormControl/useFormArray + <Form>/<Input>/<Textarea>/<Select>/<Checkbox>/<Radio>/<FieldError> + useAsyncFieldValidation + fileSchema (plans 07-01..07-10)"
provides:
  - "/showcase route Forms section exercising the full Phase 7 flow end-to-end (dev-only)"
  - "submitDemoForm + checkEmailAvailable demo server actions (safe+Exception+Logger+validate)"
  - "DemoFormBody Zod schema demonstrating field-schema derivation + i18n message keys"
affects: [phase-08-if-it-reuses-showcase-pattern, future-forms-ui-styling-phase]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Demo/showcase closing pattern for a phase gate (mirrors Phase 6 06-08): dev-only /showcase section + fake server action + manual checkpoint"
    - "useAsyncFieldValidation must be invoked from a component that is itself a descendant of <Form> (its own component boundary, not inlined in the render-prop) so its hook cycle resolves the field control via FormObjectContext"
    - "Multiple field primitives (Select + Radio) can bind to the same control name and stay in sync, since context resolution is by path/name, not by mount instance"

key-files:
  created:
    - src/app/(dev)/showcase/components/forms-demo.validator.ts
    - src/app/(dev)/showcase/components/forms-demo.actions.ts
    - src/app/(dev)/showcase/components/forms-section.tsx
  modified:
    - src/app/(dev)/showcase/page.tsx

key-decisions:
  - "EMAIL_TAKEN se lanza como error de negocio puro (`{ message: 'forms.demo.email_taken' }`, sin `details.fields`) para que <Form> lo enrute a `formError` en vez de a un campo -- alineado con must_haves.truths y el checkpoint (paso 6), no con la pseudocod literal del Task 1 que sugeria `details.fields.email`."
  - "terms usa z.boolean().refine(v => v === true) en vez de z.literal(true) -- el input type de z.literal(true) es el literal `true`, incompatible con el valor inicial `false` de un checkbox sin marcar."
  - "action prop de <Form> se pasa via un adapter local `asFormAction` que castea `(body: T) => ...` a `(data: T | FormData) => ...` -- <Form>'s FormProps tipa `action` incondicionalmente como `T | FormData` aun con `formData=false` (contravarianza de parametros, TS strict). Fix escopeado a esta demo; la firma generica de src/modules/forms/components/form.tsx queda fuera del scope de archivos de este plan."

patterns-established: []

requirements-completed: [FORM-01, FORM-02, FORM-03, FORM-04, UI-03, UI-04]

# Metrics
duration: ~25min (automated tasks only; Task 3 checkpoint pending human verification)
completed: 2026-07-09
---

# Phase 7 Plan 11: Forms Demo + Phase Gate Summary

**Demo end-to-end en `/showcase` (Input×2, Textarea, Select+Radio sincronizados, Checkbox, FieldError) contra un `DemoFormBody` Zod + `submitDemoForm`/`checkEmailAvailable` server actions, cerrando Phase 7 con un checkpoint humano pendiente.**

## Performance

- **Duration:** ~25 min (Tasks 1-2, automatizadas)
- **Completed (automated tasks):** 2026-07-09T22:25:04-03:00
- **Tasks:** 2/3 ejecutadas (Task 3 es `checkpoint:human-verify`, bloqueante, pendiente)
- **Files modified:** 4 (3 creados, 1 modificado)

## Accomplishments
- `DemoFormBody` (Zod object schema): `name`, `email`, `bio` (opcional), `role` (enum), `terms` (boolean con refine) -- todos con mensajes = claves i18n existentes (`forms.required`, `forms.max_length`) o la nueva `forms.demo.email_taken` (agregada en 07-10).
- `submitDemoForm` (server action, `safe+Exception+Logger+validate`): dispara `EMAIL_TAKEN`/409 como error de negocio puro para el email mágico `taken@example.com`.
- `checkEmailAvailable` (server action): simula 400ms de latencia de red para que el debounce/estado `validating` de `useAsyncFieldValidation` sea visible sin DB real.
- `forms-section.tsx`: sección `FormsSection` montada en `/showcase`, ejercitando los 5 field primitives (`Input` ×2, `Textarea`, `Select`, `Radio`, `Checkbox`) + `FieldError` por campo + `useAsyncFieldValidation` sobre `email` + slice `isSubmitting`/`formError` vía render-prop de `<Form>`.
- Build de producción (`bun run build`) compila limpio incluyendo la ruta `/showcase` -- confirma que el flujo SSR/RSC de la nueva sección no rompe nada.

## Task Commits

Each task was committed atomically:

1. **Task 1: Schema + server action demo** - `3928be3` (feat)
2. **Task 2: forms-section.tsx + mount en page.tsx** - `6097a16` (feat, incluye fix del schema `terms`)

**Plan metadata:** pendiente (este SUMMARY se commitea aparte; el checkpoint humano de Task 3 sigue abierto)

_Nota: no hubo tasks TDD -- ambas son `type="auto" tdd="false"`._

## Files Created/Modified
- `src/app/(dev)/showcase/components/forms-demo.validator.ts` - `DemoFormBody` + `CheckEmailAvailableBody` (Zod, mensajes = claves i18n)
- `src/app/(dev)/showcase/components/forms-demo.actions.ts` - `submitDemoForm` (EMAIL_TAKEN business error) + `checkEmailAvailable` (latencia simulada 400ms)
- `src/app/(dev)/showcase/components/forms-section.tsx` - sección `FormsSection`, componente `EmailAsyncValidation` (hook boundary), adapter `asFormAction`
- `src/app/(dev)/showcase/page.tsx` - import + montaje de `<FormsSection />` como última sección

## Decisions Made
- **EMAIL_TAKEN como `formError`, no como field-error**: el pseudocódigo literal del Task 1 (`details.fields.email`) hubiera hecho que `<Form>` enrutara el error al campo `email` (misma rama que un error de validación), contradiciendo `must_haves.truths` ("el error de negocio... aparece como `formError`") y el paso 6 del checkpoint humano ("confirmar que aparece un `formError` visible... mostrando el código EMAIL_TAKEN"). Se implementó como error de negocio puro (`{ message: "forms.demo.email_taken" }`, sin `fields`), que es el path real de `formError` en `form.tsx`.
- **`terms: z.boolean().refine(...)` en vez de `z.literal(true, ...)`**: el tipo de input de `z.literal(true)` es exactamente `true`, lo que rompe `initial: { terms: false }` (TS2322) -- un checkbox sin marcar necesita partir de `false`. El refine preserva el mismo runtime-check (debe terminar en `true` para pasar) con tipo `boolean`.
- **`asFormAction` adapter local**: `FormProps<T>.action` está tipado como `(data: T | FormData) => Promise<[...]>` incondicionalmente (soporte multipart opt-in, D-22), incluso cuando `formData` (prop de `<Form>`) es `false`. TypeScript strict rechaza pasar un `(body: T) => ...` ahí por contravarianza de parámetros -- el mismo problema que tendría el propio ejemplo JSDoc de `form.tsx` (`action={signIn}`) si se compilara. Se resolvió con un cast local (`asFormAction`) documentado inline, sin tocar `src/modules/forms/components/form.tsx` (fuera del scope de archivos de este plan). Ver "Issues Encountered" para el flag a futuro.
- **Select + Radio comparten el mismo `name="role"`**: ambos primitives resuelven el mismo control vía contexto por nombre -- se usó deliberadamente para demostrar en vivo que dos UI distintas sincronizan contra el mismo estado reactivo, sin romper el schema (un solo campo `role` en `DemoFormBody`).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] EMAIL_TAKEN implementado como business error puro, no como field-error via `details.fields`**
- **Found during:** Task 1 (Schema + server action demo)
- **Issue:** El pseudocódigo literal del plan (`throw new Exception("EMAIL_TAKEN", 409, { fields: { email: "forms.demo.email_taken" } })`) usa la misma shape (`details.fields`) que `<Form>` interpreta como error de validación por campo (bridge D-13), lo cual lo enrutaría a `<FieldError name="email">`, NO a `formError`. Esto contradice directamente `must_haves.truths` #3 y el paso 6 del checkpoint humano, que esperan explícitamente un `formError` visible con el código `EMAIL_TAKEN`.
- **Fix:** Se lanza `new Exception("EMAIL_TAKEN", 409, { message: "forms.demo.email_taken" })` sin `fields`, siguiendo el patrón estándar de business error de AGENTS.md (`{ message: "i18n.key" }`). `<Form>` lo enruta correctamente a `formError`.
- **Files modified:** `src/app/(dev)/showcase/components/forms-demo.actions.ts`
- **Verification:** Revisión de `src/modules/forms/components/form.tsx` líneas 111-126 confirma el branching `fields ? per-field : formError`. Pendiente de confirmación visual en el checkpoint (paso 6).
- **Committed in:** `3928be3` (Task 1 commit)

**2. [Rule 1 - Bug] `terms` cambiado de `z.literal(true)` a `z.boolean().refine(...)`**
- **Found during:** Task 2 (forms-section.tsx), al correr `bunx tsc --noEmit`
- **Issue:** `z.literal(true, ...)` tipa el input del schema exactamente como el literal `true` -- `initial: { ..., terms: false }` (checkbox sin marcar por default) fallaba con TS2322 (`Type 'false' is not assignable to type 'true'`).
- **Fix:** Reemplazado por `z.boolean().refine((value) => value === true, { message: "forms.required" })` -- mismo runtime-check, tipo de input `boolean`.
- **Files modified:** `src/app/(dev)/showcase/components/forms-demo.validator.ts`
- **Verification:** `bunx tsc --noEmit` -- 0 errores tras el fix.
- **Committed in:** `6097a16` (Task 2 commit)

**3. [Rule 3 - Blocking] Adapter `asFormAction` para satisfacer el tipo de `<Form action>`**
- **Found during:** Task 2 (forms-section.tsx), al correr `bunx tsc --noEmit`
- **Issue:** `FormProps<T>.action` exige `(data: T | FormData) => Promise<[...]>` sin condicionar al valor del prop `formData` (que default en `false`). Pasar `submitDemoForm` (tipado `(body: DemoFormBody) => ...`) directamente fallaba (TS2322, contravarianza de parámetros en modo strict).
- **Fix:** Se agregó `asFormAction<T>()`, un helper local que castea `(body: T) => ...` a `(data: T | FormData) => ...`. Documentado inline como seguro en runtime porque `<Form>` solo invoca `action` con `FormData` real cuando `formData=true` (que esta demo no usa). No se tocó `src/modules/forms/components/form.tsx` -- fuera del scope de archivos declarado en este plan (`files_modified`).
- **Files modified:** `src/app/(dev)/showcase/components/forms-section.tsx`
- **Verification:** `bunx tsc --noEmit` -- 0 errores. `bun run build` -- compila y genera `/showcase` sin errores.
- **Committed in:** `6097a16` (Task 2 commit)

---

**Total deviations:** 3 auto-fixed (2 Rule 1 - bugs, 1 Rule 3 - blocking)
**Impact on plan:** Los 3 fixes eran necesarios para que la demo compile y para que el comportamiento visible coincida con `must_haves.truths` y el guion del checkpoint humano. Sin scope creep -- ningún archivo fuera de la lista `files_modified` del plan fue tocado (el fix #3 se resolvió localmente en vez de modificar `form.tsx`).

## Issues Encountered
- **Flag a futuro (no bloqueante):** `FormProps<T>.action` en `src/modules/forms/components/form.tsx` tiene una firma de tipos que no compila para el caso de uso primario documentado en su propio JSDoc (`action={signIn}`, un server action `safe()`-wrapped tipado a un body concreto) cuando `formData` no se usa. Cualquier consumidor futuro de `<Form action={...}>` con TypeScript strict va a pisar el mismo TS2322 y necesitar el mismo workaround (`asFormAction` o un cast equivalente) hasta que se ajuste la firma genérica del componente (ej. condicionar el tipo de `action` al valor literal de `formData`, o exponer un overload). Se resolvió local a esta demo por estar `form.tsx` fuera del scope de archivos de 07-11.

## User Setup Required
None - no external service configuration required. La demo es 100% dev-only, sin persistencia real (ver `threat_model` del plan, T-07-18: accept, ruta `(dev)/showcase` ya excluida de producción).

## Next Phase Readiness

**Bloqueado en Task 3 (`checkpoint:human-verify`, gate="blocking").** Las Tasks 1-2 (100% automatizables) están completas, committeadas y verificadas (`tsc --noEmit` limpio, `bun lint` sin errores nuevos en los archivos tocados, `bun run build` compila y genera `/showcase`). Falta la confirmación visual/interactiva del dueño sobre los 6 pasos del checkpoint (ver el plan `07-11-PLAN.md` sección `<task type="checkpoint:human-verify">` para el detalle completo) -- ningún framework de testing con DOM real está instalado hasta Phase 10, así que esta confirmación manual es la única forma de cerrar FORM-02/FORM-03/FORM-04.

**Checkpoint Status: PENDING** -- requiere que el dueño corra `bun dev`, visite `/showcase`, y confirme (o reporte problemas en) los 6 pasos de `how-to-verify` del plan.

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-09 (Tasks 1-2; Task 3 checkpoint pendiente)*

## Self-Check: PASSED

- FOUND: src/app/(dev)/showcase/components/forms-demo.validator.ts
- FOUND: src/app/(dev)/showcase/components/forms-demo.actions.ts
- FOUND: src/app/(dev)/showcase/components/forms-section.tsx
- FOUND: src/app/(dev)/showcase/page.tsx
- FOUND commit: 3928be3
- FOUND commit: 6097a16
