---
phase: 07-forms-form-fields
plan: 01
subsystem: infra
tags: [forms, eslint-boundaries, imask, module-conventions, template-next-wolfden]

# Dependency graph
requires:
  - phase: 06-ui-primitives-toast
    provides: eslint-plugin-boundaries infra registration pattern (toast/email/upload) replicated for forms
provides:
  - "src/modules/forms/types/ (renamed from interfaces/), src/modules/forms/components/ (renamed from natives/)"
  - "forms registrado como infra en eslint.config.mjs boundaries/elements"
  - "imask@^7.6.1 instalado como dependencia real"
  - "functions/parsers.ts sin dependencia de @wolfden-ui/system (getSeparatorGroup/getSeparatorDecimal inline via Intl.NumberFormat)"
affects: [07-02, 07-03, 07-04, phases futuras que consuman src/modules/forms]

# Tech tracking
tech-stack:
  added: ["imask@^7.6.1"]
  patterns:
    - "Rename mecanico interfaces/ -> types/ y natives/ -> components/ preservando historial via git mv"
    - "Registro de modulo infra en eslint.config.mjs ANTES del catch-all domain (D-04)"

key-files:
  created: []
  modified:
    - src/modules/forms/types/*.ts (7 archivos, renombrados desde interfaces/)
    - src/modules/forms/components/* (7 archivos, renombrados desde natives/, index.tsx -> index.ts)
    - src/modules/forms/functions/array.ts
    - src/modules/forms/functions/control.ts
    - src/modules/forms/functions/object.ts
    - src/modules/forms/functions/validators.ts
    - src/modules/forms/functions/parsers.ts
    - src/modules/forms/contexts/array.ts
    - src/modules/forms/contexts/control.ts
    - src/modules/forms/contexts/object.ts
    - src/modules/forms/hooks/use-change-error.ts
    - src/modules/forms/hooks/use-change-status.ts
    - src/modules/forms/hooks/use-change-value.ts
    - src/modules/forms/hooks/use-control-context.ts
    - src/modules/forms/hooks/use-form-array.ts
    - src/modules/forms/hooks/use-form-control.ts
    - src/modules/forms/hooks/use-form-object.ts
    - src/modules/forms/index.ts
    - eslint.config.mjs
    - package.json
    - bun.lock

key-decisions:
  - "getSeparatorGroup/getSeparatorDecimal se inlinearon como funciones privadas en parsers.ts usando Intl.NumberFormat en vez de crear un helper compartido, tal como especifico el plan"
  - "forms registrado como infra (no domain) en eslint boundaries, en la misma posicion que toast/email/upload, antes del catch-all domain"

requirements-completed: [FORM-01, FORM-02, FORM-03, FORM-04]

# Metrics
duration: ~12min
completed: 2026-07-09
---

# Phase 07 Plan 01: Rename + compliance base de src/modules/forms Summary

**Modulo forms renombrado a la convencion del template (types/, components/), registrado como infra en eslint-plugin-boundaries, con imask instalado y functions/parsers.ts liberado de la dependencia inexistente @wolfden-ui/system.**

## Performance

- **Duration:** ~12 min
- **Tasks:** 2
- **Files modified:** 33 (29 en Task 1 vía git mv/edits + 4 en Task 2)

## Accomplishments
- `src/modules/forms/interfaces/` renombrado a `src/modules/forms/types/` (7 archivos) y `src/modules/forms/natives/` a `src/modules/forms/components/` (7 archivos, incluyendo `index.tsx` → `index.ts`) usando `git mv` para preservar historial.
- Los 20 archivos del módulo que importaban desde las rutas viejas (`../interfaces`, `./interfaces`, `../natives`, `./natives`) quedaron corregidos a `../types`, `./types`, `../components`, `./components`.
- `eslint.config.mjs` registra `{ type: "infra", pattern: "src/modules/forms/**" }` en `settings."boundaries/elements"`, en la misma posición que `toast/email/upload`, antes del catch-all `domain`.
- `imask@^7.6.1` instalado como dependencia real (resuelve los imports `IMask`, `Masked`, `InputMask`, `MaskedOptions` que ya usaba `components/input.tsx`).
- `functions/parsers.ts` ya no importa `@wolfden-ui/system`: `getSeparatorGroup`/`getSeparatorDecimal` quedaron inlineadas como funciones privadas del archivo usando `Intl.NumberFormat(...).formatToParts(...)`, con el mismo comportamiento que antes (`Parsers.parseNumber` sin cambios de firma ni de lógica de negocio).

## Task Commits

Each task was committed atomically:

1. **Task 1: Renombrar interfaces/ a types/ y natives/ a components/, corregir todos los imports** - `d237dda` (refactor)
2. **Task 2: Registrar forms como infra en eslint, instalar imask, eliminar @wolfden-ui/system de parsers.ts** - `42df1ce` (feat)

**Plan metadata:** (pending final commit — orchestrator merges wave)

_Note: worktree mode — STATE.md/ROADMAP.md not updated by this agent; orchestrator owns those writes after wave merge._

## Files Created/Modified
- `src/modules/forms/types/*.ts` - Renombrado desde `interfaces/`, 7 archivos, sin cambios de contenido más allá de imports internos ya corregidos
- `src/modules/forms/components/*` - Renombrado desde `natives/`, 7 archivos, `index.tsx` renombrado a `index.ts` (sin JSX, mirror de `src/modules/toast/index.ts`)
- `src/modules/forms/functions/*.ts`, `contexts/*.ts`, `hooks/*.ts`, `index.ts` - Imports relativos corregidos a las nuevas rutas
- `src/modules/forms/functions/parsers.ts` - Eliminado import de `@wolfden-ui/system`; `getSeparatorGroup`/`getSeparatorDecimal` inline con `Intl.NumberFormat`
- `eslint.config.mjs` - Agregada entrada infra para `src/modules/forms/**`
- `package.json` / `bun.lock` - Agregada dependencia `imask@^7.6.1`

## Decisions Made
- Inlinear `getSeparatorDecimal`/`getSeparatorGroup` directamente en `parsers.ts` (no crear un servicio compartido nuevo) — es exactamente lo que especificó el plan y evita expandir el scope de esta wave mecánica.
- Ningún cambio de comportamiento: el rename de Task 1 es puro, y la lógica de `Parsers.parseNumber` en Task 2 es idéntica, solo cambia el origen de las dos funciones auxiliares.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

Ninguno. `bunx tsc --noEmit` no reporta errores "Cannot find module" para rutas dentro de `src/modules/forms/types` ni `src/modules/forms/components`. Los errores de TS restantes en el módulo (`use-form-control.ts`, `use-form-object.ts`, `use-form-array.ts` importando `@wolfden-ui/system`, y algunos errores de tipos pre-existentes en `use-change-*.ts`/`input.tsx`) son esperados y quedan explícitamente diferidos al plan 07-03 según el propio plan 07-01. `bun lint` no reporta ningún error de `boundaries/element-types` (solo warnings de deprecación del plugin, no relacionados a este plan); los errores de lint pre-existentes (`no-explicit-any`, `prefer-const`) en el módulo están fuera de scope de esta wave mecánica.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- La base mecánica del módulo `forms` queda lista: estructura de carpetas conforme a `src/modules/AGENTS.md`, `forms` reconocido como infra por `eslint-plugin-boundaries`, `imask` instalado.
- Quedan pendientes para 07-03 (según lo anotado explícitamente en el plan): las 3 referencias restantes a `@wolfden-ui/system` en `hooks/use-form-control.ts`, `hooks/use-form-object.ts`, `hooks/use-form-array.ts` (imports de `useDebounce`/`useDebounceMap`), que hoy siguen rotas.
- Ningún bloqueo para 07-02 o planes posteriores de la Fase 7 que dependan de la estructura `types/`/`components/` ya renombrada.

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-09*
