---
phase: 07-forms-form-fields
plan: 17
subsystem: forms
tags: [zod, forms, field-primitives, type-safety, components]

# Dependency graph
requires:
  - phase: 07-forms-form-fields (07-15)
    provides: "useFormControl<S extends ZodType<any>>(schema, { name, control }) Zod-nativo"
  - phase: 07-forms-form-fields (07-12)
    provides: "ParseFn eliminado + ControlSchema retirado -- los primitives ya no pueden construir el objeto inline viejo"
provides:
  - "Input/Textarea/Select/Checkbox/Radio con prop schema?: ZodType reemplazando validators/asyncValidators/parse"
  - "los 5 field primitives compilan contra la firma Zod-nativa de useFormControl (07-15): useFormControl(props.schema ?? z.any(), { name, control })"
affects: [07-18, 07-19]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "cada field primitive expone una unica prop schema?: ZodType<valor-nativo> para el caso standalone; dentro de <Form> el control real viene del contexto y el createdControl (derivado de schema) se descarta"
    - "z.any() como fallback seguro cuando se omite schema -- ese control solo se usa standalone sin schema (validacion opt-out explicita)"

key-files:
  created: []
  modified:
    - src/modules/forms/components/input.tsx
    - src/modules/forms/components/textarea.tsx
    - src/modules/forms/components/select.tsx
    - src/modules/forms/components/checkbox.tsx
    - src/modules/forms/components/radio.tsx

key-decisions:
  - "El import de ../types/common se removio por completo de los 5 archivos: tras quitar validators/asyncValidators/parse, ninguno consumia ValidatorFn/AsyncValidatorFn (y ParseFn ya no existia desde 07-12). ControlStore/FormControl vienen de ../types/control, no de common -- ese import se conserva"
  - "El tipo del prop schema se alinea al value nativo de cada elemento: Input string|number|readonly string[], Textarea/Radio string, Select string|string[], Checkbox boolean"
  - "defaultValue/value (Input/Textarea), value (Select), checked/defaultChecked (Checkbox/Radio) se siguen destructurando fuera de restProps aunque ya no alimentan el control -- evitan spread sobre el elemento controlado (React warning controlled/uncontrolled)"

requirements-completed: [FORM-01, FORM-02]

# Metrics
duration: ~10min
completed: 2026-07-11
---

# Phase 7 Plan 17: Field primitives consumen useFormControl Zod-nativo Summary

**Los 5 field primitives (`Input`/`Textarea`/`Select`/`Checkbox`/`Radio`) dejan de construir el objeto inline `{ value, isDisabled, isReadonly, validators, asyncValidators, parse }` (tipo `ControlSchema` retirado en 07-12) y ahora pasan un unico Zod schema a `useFormControl(props.schema ?? z.any(), { name, control })`, cerrando los 10 errores tsc (2 por archivo) que los primitives aportaban al baseline; el masking imask de `Input` no se toca (D-31 no afecta el masking, solo el concepto de parse a nivel schema).**

## Performance

- **Duration:** ~10 min
- **Completed:** 2026-07-11
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- **Input/Textarea (Task 1):** `InputProps`/`TextareaProps` cambian `validators?: ValidatorFn[]` / `asyncValidators?: AsyncValidatorFn[]` / `parse?: ParseFn` por una unica prop `schema?: ZodType<string | number | readonly string[]>` (Input) / `schema?: ZodType<string>` (Textarea). La llamada `useFormControl({ value, isDisabled, isReadonly, validators, asyncValidators, parse }, ...)` pasa a `useFormControl(schema ?? z.any(), { name, control })`. El JSDoc `@example` de `Input` (que referenciaba el removido `Validators`) se actualizo al patron standalone con `schema`.
- **Select/Checkbox/Radio (Task 2):** mismo patron. `schema?: ZodType<string | string[]>` (Select, respetando `multiple`), `schema?: ZodType<boolean>` (Checkbox), `schema?: ZodType<string>` (Radio). La logica de `multiple` en Select y de `checked`/`value` en Checkbox/Radio se conserva intacta.
- **Import cleanup:** los 5 archivos removieron por completo `import { AsyncValidatorFn, ParseFn, ValidatorFn } from "../types/common"` (ninguno usaba mas esos tipos; `ParseFn` ademas ya no existia desde 07-12) y agregaron `import { z, ZodType } from "zod"`. `ControlStore`/`FormControl` siguen viniendo de `../types/control`.
- **tsc 4 → los 5 primitives en cero.** Los 10 errores que los primitives aportaban al baseline (checkbox/input/radio/select/textarea, 2 c/u) quedaron cerrados. Ver "Issues Encountered" para los 4 restantes.

## Task Commits

1. **Task 1: Input/Textarea consume useFormControl con schema Zod** - `09e16c0` (refactor)
2. **Task 2: Select/Checkbox/Radio consumen useFormControl con schema Zod** - `bf2a3dd` (refactor)

**Plan metadata:** (final docs commit)

## Files Created/Modified
- `src/modules/forms/components/input.tsx` - prop `schema?: ZodType<string | number | readonly string[]>`; `useFormControl(schema ?? z.any(), ...)`; masking imask sin cambios; JSDoc example modernizado
- `src/modules/forms/components/textarea.tsx` - prop `schema?: ZodType<string>`; misma llamada Zod-nativa
- `src/modules/forms/components/select.tsx` - prop `schema?: ZodType<string | string[]>`; logica `multiple` intacta
- `src/modules/forms/components/checkbox.tsx` - prop `schema?: ZodType<boolean>`; logica `checked`/`defaultChecked` intacta
- `src/modules/forms/components/radio.tsx` - prop `schema?: ZodType<string>`; logica `checked`/`value` intacta

## Decisions Made
- **Import `../types/common` removido entero de los 5 archivos.** Tras quitar las 3 props, ninguno consumia `ValidatorFn`/`AsyncValidatorFn`, y `ParseFn` ya no existia (07-12). `ControlStore`/`FormControl` provienen de `../types/control` (no de `common`), asi que ese import se preserva sin cambios.
- **Tipos de `schema` alineados al value nativo del elemento.** Input `string | number | readonly string[]` (el value nativo de `<input>`), Textarea/Radio `string`, Select `string | string[]` (soporta `multiple`), Checkbox `boolean`. Coherente con lo que cada control emite a `setValue`.
- **`z.any()` como fallback seguro.** Cuando se omite `schema`, el control creado usa `z.any()` — pero ese control SOLO se usa standalone sin schema (el consumidor opta explicitamente por no validar, mismo nivel de responsabilidad que omitir `validators` en v1). Dentro de `<Form>` el `contextControl` gana por precedencia y el `createdControl` derivado de `z.any()` se descarta sin efecto observable (T-07-27 aceptado).
- **`defaultValue`/`value`/`checked`/`defaultChecked` se mantienen destructurados.** Aunque ya no alimentan el control (el valor inicial vive en el schema via `.default()`, D-30), siguen extrayendose para no spread-earse sobre el elemento controlado y disparar el warning controlled/uncontrolled de React.

## Deviations from Plan
None - plan executed exactly as written. (El JSDoc `@example` de Input se actualizo como higiene, dentro del alcance de "primitive rewrite" — no cambia comportamiento.)

## Issues Encountered
- **tsc: 4 errores restantes, ninguno originado en los 5 archivos de este plan** (verificado con filtro por archivo). Son consumos esperados que las waves siguientes cierran:
  - `src/app/(dev)/showcase/components/forms-section.tsx` (3): importa `useAsyncFieldValidation` (eliminado en 07-15, D-28), un `value` con `any` implicito, y usa `<Form schema=...>` (prop removida por D-32 en 07-16) → rewire del showcase en **07-18/07-19**.
  - `scripts/check-foundations.ts` (1): invariante v1 con la shape vieja (`{ value: ... }` sobre `FormObjectFieldSchema`) → **07-19**.
- **Prettier/lint del modulo (preexistente, NO introducido por este plan).** El modulo `forms/` es codigo preexistente del dueno escrito sin semicolons; los cambios respetan el estilo circundante (sin semicolons, `ZodType<any>` como el resto del modulo). Normalizacion module-wide diferida a 07-19 (consistente con 07-15/07-16).

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Los 5 field primitives compilan contra la firma Zod-nativa de `useFormControl` (07-15) y exponen el contrato de props coherente con D-26/D-27/D-31 (schema unico, sin `parse` suelto). El showcase (07-18) ya puede escribir `<Input name="email" />` dentro de `<Form>` sin props de validacion sueltas.
- Baseline tsc a la entrada de 07-18: 4 errores (3 showcase + 1 check-foundations), todos planificados.

## Self-Check: PASSED

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-11*
