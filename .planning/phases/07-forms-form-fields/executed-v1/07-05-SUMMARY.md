---
phase: 07-forms-form-fields
plan: 05
subsystem: ui
tags: [react-19, forms, ref-as-prop, next-intl, zustand]

# Dependency graph
requires:
  - phase: 07-forms-form-fields (07-01)
    provides: forms como modulo infra (components/, types/), imask instalado
provides:
  - Input y Textarea migrados de forwardRef a ref-as-prop (React 19, D-19)
  - Select, Checkbox y Radio migrados de forwardRef a ref-as-prop (React 19, D-19)
  - FieldError -- componente que resuelve y traduce el error i18n distilado de un control (D-15)
affects: [07-06, 07-07, 07-08, 07-09, 07-10, 07-11]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "ref como prop directa (no forwardRef) en los 5 field primitives de forms, alineado con D-20/D-19 de AGENTS.md"
    - "FieldError separa el rendering del error del input (input-only separation, D-15)"

key-files:
  created:
    - src/modules/forms/components/field-error.tsx
  modified:
    - src/modules/forms/components/input.tsx
    - src/modules/forms/components/textarea.tsx
    - src/modules/forms/components/select.tsx
    - src/modules/forms/components/checkbox.tsx
    - src/modules/forms/components/radio.tsx
    - src/modules/forms/components/index.ts

key-decisions:
  - "Los props de cada field primitive usan Omit<ComponentProps<'x'>, 'ref'> antes de agregar el campo ref propio tipado a XRef -- evita el conflicto de tipos entre el ref nativo (Ref<HTMLXElement>) heredado de ComponentProps y el ref custom (Ref<XRef>) que incluye el controller"
  - "FieldError usa un ControlStore fallback null-safe module-level (mismo patron que el fallback interno de useControlContext) para poder llamar useStore incondicionalmente cuando el control aun no existe en el contexto"
  - "FieldError implementa error/isTouched como selectors separados de zustand (useStore x2), tal como especifica la interfaz del plan"

patterns-established:
  - "Contrato ref-as-prop para field primitives: Omit<ComponentProps<E>, 'ref'> & { ref?: Ref<XRef> }, ref extraido en la desestructuracion del parametro, useImperativeHandle sin cambios"

requirements-completed: [UI-03, UI-04]

# Metrics
duration: ~12min
completed: 2026-07-10
---

# Phase 07 Plan 05: Field primitives ref-as-prop + FieldError Summary

**Los 5 field primitives de forms (Input/Textarea/Select/Checkbox/Radio) migrados de forwardRef a ref-as-prop (React 19), y nuevo componente FieldError que traduce el error i18n distilado de un control sin acoplar el rendering de error a los inputs.**

## Performance

- **Duration:** ~12 min
- **Started:** 2026-07-10T00:25:00Z
- **Completed:** 2026-07-10T00:39:29Z
- **Tasks:** 3
- **Files modified:** 7 (6 modificados + 1 creado)

## Accomplishments
- Input y Textarea sin `forwardRef`, ref como prop directa conservando `useImperativeHandle` para exponer `InputRef`/`TextareaRef` (elemento DOM + controller)
- Select, Checkbox y Radio sin `forwardRef`, mismo patron ref-as-prop
- `FieldError` nuevo: resuelve el control por `name` via `useControlContext`, lee `error`/`isTouched` con selectors separados de zustand, traduce `error.key`/`error.params` con `useTranslations` de next-intl (sin namespace fijo), nunca usa `dangerouslySetInnerHTML`
- Barrel de componentes (`components/index.ts`) actualizado con el export de `FieldError`

## Task Commits

Each task was committed atomically:

1. **Task 1: input.tsx y textarea.tsx -- migracion ref-as-prop** - `01d242e` (refactor)
2. **Task 2: select.tsx, checkbox.tsx, radio.tsx -- migracion ref-as-prop** - `f32594e` (refactor)
3. **Task 3: field-error.tsx nuevo (D-15) + barrel de componentes** - `1297760` (feat)

**Plan metadata:** (este commit, docs)

_Note: TDD tasks (Task 3) no tienen archivos de test dedicados -- el template no incluye Vitest/Jest aun (Phase 10 los instala); la verificacion de comportamiento se hizo con los grep automatizados del plan mas revision manual del codigo contra los `<behavior>` declarados._

## Files Created/Modified
- `src/modules/forms/components/input.tsx` - Input sin forwardRef, ref como prop; mascara imask y useImperativeHandle sin cambios
- `src/modules/forms/components/textarea.tsx` - Textarea sin forwardRef, ref como prop
- `src/modules/forms/components/select.tsx` - Select sin forwardRef, ref como prop; logica de `multiple` sin cambios
- `src/modules/forms/components/checkbox.tsx` - Checkbox sin forwardRef, ref como prop; `checked`/`defaultChecked` sin cambios
- `src/modules/forms/components/radio.tsx` - Radio sin forwardRef, ref como prop; `checked`/`defaultChecked` sin cambios
- `src/modules/forms/components/field-error.tsx` - Nuevo. Renderiza `<span role="alert">{t(error.key, error.params)}</span>` solo cuando hay error y el control fue tocado
- `src/modules/forms/components/index.ts` - Agrega export de `FieldError`

## Decisions Made
- **Omit `ref` de `ComponentProps<E>` antes de agregar el ref custom.** `ComponentProps<"input"|"textarea"|"select">` en React 19 ya incluye `ref?: Ref<HTMLXElement>` (via `ClassAttributes extends RefAttributes`). Intersectar eso directamente con `{ ref?: Ref<XRef> }` produciria un tipo `ref` interseccion de dos `Ref<>` distintos. Se opto por `Omit<ComponentProps<E>, "ref"> & { ref?: Ref<XRef> }` para evitar ambiguedad de tipos y dejar `XRef` (que extiende el elemento nativo + `controller`) como la unica fuente de verdad del tipo de ref expuesto.
- **FieldError usa un fallback store null-safe module-level.** `useStore` de zustand requiere un `StoreApi` no-nulo, pero `useControlContext(name)` puede devolver `null` (contexto ausente o `name` sin match). Se replico el mismo patron que ya usa `useControlContext` internamente (`getState: () => ..., subscribe: () => () => {}, ...`) para poder llamar `useStore` incondicionalmente sin violar reglas de hooks.
- **Selectors separados para `error` e `isTouched`** (dos llamadas a `useStore`), tal como especifica la seccion `<interfaces>`/`<action>` del plan, en vez de un solo selector combinado.

## Deviations from Plan

None - plan executed exactly as written. El shape de `ValidatorError` (`{key, params?}`) que consume `FieldError` corresponde al contrato documentado en `<interfaces>` del plan como "post-07-04" -- 07-04 corre en paralelo (misma wave, mismo `depends_on: ["07-01"]`) en otro worktree y aun no esta mergeado en este branch al momento de ejecutar 07-05, por lo que `types/common.ts` en este snapshot todavia define `ValidatorError = Record<string, any> | null`. Esto no bloquea la implementacion: `error.key`/`error.params` tipan como `any` bajo el shape actual y quedaran correctamente tipados una vez el orchestrator mergee ambos branches. No se modifico `types/common.ts` en este plan (fuera de scope de 07-05, corresponde a 07-04).

## Issues Encountered

`bunx tsc --noEmit` sobre el proyecto completo reporta errores preexistentes no relacionados a este plan: modulo `imask` y `@wolfden-ui/system` no resuelven (dependencias declaradas en `package.json`/`bun.lock` pero `node_modules` desactualizado/no instalado en el entorno de ejecucion), y un mismatch de tipos generico preexistente en `input.tsx` (uso de `ControlStore<string | number | readonly string[]>` en `useChangeValue`, no tocado por este plan). Ningun error nuevo se origina en los archivos modificados por 07-05 (verificado por diff antes/despues de los cambios). `bun run scripts/check-foundations.ts` corre en verde ("All foundations checks passed").

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Los 5 field primitives cumplen el contrato ref-as-prop de AGENTS.md (D-20/D-19); planes posteriores de Phase 7 (form composition, showcase) pueden consumirlos sin ajustes adicionales de tipos.
- `FieldError` esta disponible desde el barrel (`@/modules/forms/components` o el barrel raiz que lo reexporte) para que futuros planes (ej. 07-06 en adelante) lo integren en los primitives o en paginas de ejemplo.
- Pendiente (fuera de scope de 07-05): confirmar que `node_modules` incluya `imask` una vez el entorno se reinstale, para que `bunx tsc --noEmit` quede completamente verde a nivel de fase.

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-10*

## Self-Check: PASSED

Todos los archivos declarados (input.tsx, textarea.tsx, select.tsx, checkbox.tsx, radio.tsx, field-error.tsx, index.ts, 07-05-SUMMARY.md) existen en disco. Todos los commits de tarea (01d242e, f32594e, 1297760, d88ea22) existen en el historial de git.
