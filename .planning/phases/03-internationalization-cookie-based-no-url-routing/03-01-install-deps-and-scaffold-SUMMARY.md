---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 01
subsystem: scaffold
tags: [intl, dependencies, constants, module-scaffold]
requires:
  - APP_NAME from src/constants/environments.ts
  - src/modules/AGENTS.md per-module convention
provides:
  - next-intl@4.12.0 (^4.11.1) runtime dependency
  - LOCALE_COOKIE constant from @/constants
  - LOCALE_COOKIE_MAX_AGE constant from @/constants (1 año en seconds)
  - src/modules/intl/ infra module (3rd after database + session)
  - placeholder barrel @/modules/intl
  - placeholder @/modules/intl/interfaces convention slot
affects:
  - package.json (next-intl added in alphabetical position between next and react)
  - bun.lock (lockfile rebuilt)
  - src/constants/index.ts (extended — existing exports untouched)
tech-stack:
  added:
    - next-intl@^4.11.1 (resolved 4.12.0)
  patterns:
    - "Constants derived from APP_NAME (D-10, mirror SESSION_STORAGE precedent)"
    - "Placeholder barrel keeps `@/modules/intl` importable from day one"
    - "Interfaces folder per src/modules/AGENTS.md convention (Phase 2 D-13)"
key-files:
  created:
    - src/modules/intl/index.ts
    - src/modules/intl/interfaces/index.ts
  modified:
    - package.json
    - bun.lock
    - src/constants/index.ts
decisions:
  - "D-10 implemented verbatim: LOCALE_COOKIE = `${APP_NAME}:locale` + LOCALE_COOKIE_MAX_AGE = 60*60*24*365 seconds"
  - "next-intl placed in `dependencies` (runtime), NOT devDependencies"
  - "Resolved version 4.12.0 satisfies ^4.11.1 caret (latest minor at install time)"
  - "No direct @formatjs/intl-localematcher / negotiator dependency — D-07 hand-rolled matcher pattern preserved"
  - "No empty subfolders pre-created under src/modules/intl/ — plans 03-03..03-12 add server/client/constants/helpers/types as needed"
metrics:
  duration: ~6m
  completed: 2026-05-25T21:11:00Z
  tasks: 3
  files_created: 2
  files_modified: 3
---

# Phase 3 Plan 01: Install Deps and Scaffold Summary

**One-liner:** Pinneo `next-intl@^4.11.1` como runtime dep, expongo `LOCALE_COOKIE` / `LOCALE_COOKIE_MAX_AGE` desde `@/constants`, y creo el scaffold mínimo de `src/modules/intl/` (barrel + interfaces placeholder) para desbloquear toda Wave 2+ de Phase 3.

## What Was Built

Phase 3 arranca con tres movimientos atómicos que dejan el terreno listo para que los siguientes 11 plans construyan sobre superficie estable:

1. **Dependency landing (Task 1):** `bun add next-intl@^4.11.1` resolvió `4.12.0` y lo dejó en `dependencies` (consumido por código de aplicación en runtime, no por tooling). Orden alfabético de `dependencies` preservado: `mongoose → nanoid → next → next-intl → react → react-dom → zod → zustand`. **No** se instalaron `@formatjs/intl-localematcher` ni `negotiator` directos — D-07 prescribe un matcher hand-rolled (plan 03-04) y la decisión de vendor-lock-in mínimo del PROJECT.md lo refuerza. Tampoco `@types/next-intl` (la lib ships sus propios types).

2. **Shared cookie name (Task 2):** Extiendo `src/constants/index.ts` con dos exports SCREAMING_SNAKE_CASE que mirror el precedent `SESSION_STORAGE`:
   - `LOCALE_COOKIE = \`${APP_NAME}:locale\`` → namespacea por app para evitar colisiones cuando múltiples apps Wolfden-derived comparten dominio.
   - `LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 año en seconds` → comment inline explicita la unidad porque diverge a propósito de `SESSION_EXPIRES_IN` (ms): Next 16 `cookies().set({ maxAge })` espera **seconds**, no ms.

3. **Module scaffold (Task 3):** Creo `src/modules/intl/` con dos archivos placeholder:
   - `index.ts`: barrel placeholder con `export {};` + comment explicando qué plan llena cada export (`03-03` constants, `03-04..03-07` helpers/queries, `03-06` setLocale, `03-12` LocaleSwitcher). Esto garantiza que `import {} from "@/modules/intl"` resuelve desde día uno.
   - `interfaces/index.ts`: copia verbatim del precedent `database/interfaces/index.ts` (`export {};`). Cumple la convención per-module de `src/modules/AGENTS.md`; Phase 5 puede usarlo para transport hooks (D-23).

**No se pre-crearon** los subfolders `server/`, `client/`, `constants/`, `helpers/`, `types/` — ESLint y tsc se quejan de roots vacíos. Cada plan posterior crea su carpeta cuando aterriza su contenido (D-20).

## Architecture Touched

- **Constants layer** (`src/constants/`): patrón "derived from APP_NAME" reforzado — ahora hay dos cookie-namespacers (`SESSION_STORAGE`, `LOCALE_COOKIE`). El convention queda explícita para futuros tokens.
- **Module layer** (`src/modules/`): infra module count sube de 2 a 3 (`database`, `session`, **`intl`**). Estructura per-module convention preserved.
- **No cross-module imports introduced** — el barrel está vacío y nadie consume `@/modules/intl` aún. Plan 03-02 (siguiente) ya puede empezar a poblarlo.

## Tasks Completed

| # | Name                                                     | Type | Commit  | Files                                                              |
| - | -------------------------------------------------------- | ---- | ------- | ------------------------------------------------------------------ |
| 1 | Install next-intl@^4.11.1 and verify peer deps           | auto | 28c7950 | `package.json`, `bun.lock`                                         |
| 2 | Add LOCALE_COOKIE + LOCALE_COOKIE_MAX_AGE constants      | auto | 349089e | `src/constants/index.ts`                                           |
| 3 | Scaffold src/modules/intl/ with barrel + interfaces      | auto | 4179da2 | `src/modules/intl/index.ts`, `src/modules/intl/interfaces/index.ts`|

## Verification

Todas las acceptance criteria del plan se cumplieron en cada task; las plan-level verifications adicionales:

- `bun install --frozen-lockfile` → exit 0 (lockfile coherente con package.json)
- `npx tsc --noEmit` → exit 0 (strict typecheck)
- `bun lint` → solo warnings pre-existentes v5→v6 de eslint-plugin-boundaries (deferred desde Phase 1/2; no son errores).
- `bun run build` → exit 0 (full Next 16 build con Turbopack; 4/4 static pages OK).
- `bun run check:foundations` → exit 0 (todas las assertions Phase 1 + Phase 2 siguen pasando — sin regresiones).
- Regresión: `grep -c '^export const SESSION_' src/constants/index.ts` → `2` (los dos exports de Phase 1/2 intactos).
- Regresión: `grep -r "next-intl" src/modules/intl/` → cero matches (intencional — el provider mount es Phase 03-08).

## Decisions Made

- **next-intl pin = `^4.11.1`** (registry-verified 2026-05-25; resolved a `4.12.0` latest minor). Caret permite minor bumps, mayor requiere planning explícito.
- **Comment inline en `LOCALE_COOKIE_MAX_AGE`** — escribir `// 1 año en seconds` evita el bug obvio "¿es ms como SESSION_EXPIRES_IN?". La inconsistencia de unidades entre los dos exports es deliberate (lo dicta Next 16 cookie API).
- **Barrel placeholder con `export {};`** — alternativa "no file at all" fue descartada: dejaría `import {} from "@/modules/intl"` rompiendo cualquier consumer adelantado. El placeholder es 4 líneas y desbloquea Wave 2.
- **No-pre-crear subfolders** — alternativa "scaffold full skeleton" fue descartada por D-20: tsc/ESLint chillan con roots vacíos y los plans 03-03..03-12 ya saben qué crear.

## Deviations from Plan

**None — plan ejecutado exactamente como estaba escrito.** Toda decisión-of-the-moment (orden de tasks, exact wording de commits) cae dentro de Claude's Discretion del plan.

## Known Stubs

- `src/modules/intl/index.ts` exporta `{}`. **Intencional** — placeholder hasta plans 03-03..03-12. El comment en el archivo documenta qué plan llena cada export.
- `src/modules/intl/interfaces/index.ts` exporta `{}`. **Intencional** — placeholder per convention (mirror del `database/interfaces/index.ts`).

Ningún stub bloquea el goal del plan (desbloquear Wave 2+); de hecho son el goal.

## Files Touched

**Created (2):**
- `src/modules/intl/index.ts` (4 LOC — barrel placeholder)
- `src/modules/intl/interfaces/index.ts` (1 LOC — `export {};`)

**Modified (3):**
- `package.json` (+1 line — next-intl dep)
- `bun.lock` (~80 lines added — 20 packages incl. transitive)
- `src/constants/index.ts` (+3 lines — LOCALE_COOKIE + LOCALE_COOKIE_MAX_AGE + blank line)

## Self-Check: PASSED

- File `package.json` contains `next-intl`: FOUND
- File `src/constants/index.ts` exports `LOCALE_COOKIE`: FOUND
- File `src/modules/intl/index.ts`: FOUND
- File `src/modules/intl/interfaces/index.ts`: FOUND
- Commit `28c7950` (Task 1): FOUND
- Commit `349089e` (Task 2): FOUND
- Commit `4179da2` (Task 3): FOUND
