---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 12
subsystem: i18n
tags: [next-intl, react, client-component, useTransition, useLocale, smoke-tests, agents-md]

# Dependency graph
requires:
  - phase: 03-internationalization-cookie-based-no-url-routing
    provides: [setLocale action (03-09), NextIntlClientProvider mount (03-10), messages catalogs (03-11)]
provides:
  - "<LocaleSwitcher /> standalone client component (re-exported from @/modules/intl)"
  - "AGENTS.md i18n section documenting resolution order, cookie, conventions, anti-patterns, Turbopack HMR caveat"
  - "scripts/check-foundations.ts extendido con 22 assertions Phase 3 (total 63 OK)"
affects: [phase-04-auth-real, phase-09-dashboard-topbar, phase-10-testing]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Client component → server action via useTransition (D-31)"
    - "Standalone module delivery (LocaleSwitcher exists pero NO mount automático — D-32/D-33)"
    - "Smoke check extension pattern (Phase 1/2/3 incremental, runtime invariants)"

key-files:
  created:
    - "src/modules/intl/client/locale-switcher.tsx"
    - ".planning/phases/03-internationalization-cookie-based-no-url-routing/03-12-SUMMARY.md"
  modified:
    - "src/modules/intl/index.ts"
    - "AGENTS.md"
    - "scripts/check-foundations.ts"

key-decisions:
  - "LocaleSwitcher NO se monta en root layout en Phase 3 — delivery standalone, mount real en Phase 9 dashboard topbar (D-32/D-33)"
  - "Test value bumped 1234.56 → 1234567.89 en formatNumber assertion porque CLDR `es` hereda minimumGroupingDigits=2 de España (Rule 1 fix in-flight)"
  - "CLAUDE.md NO regenerado — line 1 `@AGENTS.md` pulla la nueva sección automáticamente"

patterns-established:
  - "Client switcher pattern: useLocale + useTransition + server action + disabled-while-pending"
  - "Documentation pattern: i18n section en AGENTS.md cubre resolution order, anti-patterns, Turbopack workaround como bloque cohesivo"

requirements-completed: [I18N-05, I18N-06]

# Metrics
duration: 6min
completed: 2026-05-26
---

# Phase 03 Plan 12: Locale Switcher, AGENTS.md i18n section, and smoke check extension — Summary

**`<LocaleSwitcher />` standalone client component (`useLocale` + `useTransition` + `setLocale`), AGENTS.md i18n conventions section with Turbopack HMR caveat (#91768), y 22 nuevas assertions en `check-foundations.ts` (63 OK total) que validan LOCALE_COOKIE, SUPPORTED_LOCALES, matchAcceptLanguage, formatters en+es, validate.fields shape y catalog deep-equality.**

## Performance

- **Duration:** ~6 min
- **Started:** 2026-05-26T04:41:43Z
- **Completed:** 2026-05-26T04:47:30Z
- **Tasks:** 3
- **Files modified:** 4 (1 created, 3 modified)

## Accomplishments

- LocaleSwitcher: `"use client"` `<select>` que lee locale activo via `useLocale()`, dispara `setLocale({ locale })` via `useTransition` y queda disabled mientras la action está in-flight. Re-exportado desde `@/modules/intl` para el mount real en Phase 9.
- AGENTS.md: nueva sección `### i18n (next-intl 4, cookie-based)` con resolution order (user → cookie → Accept-Language → DEFAULT_LOCALE), cookie name+TTL, validate.fields contract, patterns server/client/formatters, anti-patterns (services/ no importa intl/, no traducir server-side), y el workaround Turbopack HMR `bun dev --turbo=false` documentando Next issue #91768.
- check-foundations.ts: 22 nuevas assertions Phase 3 cubriendo LOCALE_COOKIE constant + 1-año TTL, SUPPORTED_LOCALES contiene en+es + DEFAULT_LOCALE === "en", matchAcceptLanguage en 4 casos (prefix match es/en, miss devuelve null, header vacío tolerado), formatNumber/Currency/Date en+es, validate.fields shape (con i18n keys, sin `.params` antiguo), y deep-equal key shape en messages/en.json y messages/es.json más presencia de errors.internal, errors.locale_invalid, db.uri.required.

## Task Commits

Each task was committed atomically:

1. **Task 1: LocaleSwitcher client component + barrel update** — `f9f9d61` (feat)
2. **Task 2: AGENTS.md i18n section + Turbopack HMR caveat** — `a277a3e` (docs)
3. **Task 3: scripts/check-foundations.ts Phase 3 invariants** — `2b80a2f` (test)

## Files Created/Modified

- `src/modules/intl/client/locale-switcher.tsx` — Standalone `"use client"` `<select>` driven by `useLocale()` + `setLocale()` + `useTransition()`
- `src/modules/intl/index.ts` — Added `export { LocaleSwitcher } from "./client/locale-switcher"`
- `AGENTS.md` — New `### i18n (next-intl 4, cookie-based)` section (40 líneas) documentando conventions + Turbopack HMR workaround
- `scripts/check-foundations.ts` — 22 Phase 3 assertions agregadas + nuevos imports (`LOCALE_COOKIE`, `SUPPORTED_LOCALES`, matchers, formatters, validate, zod)

## Decisions Made

- **No mount automático del switcher** (D-32/D-33). El componente es delivery standalone; Phase 9 (dashboard topbar) lo monta. Razón: Phase 3 es infra, Phase 9 es UI — separar deja la responsabilidad clara.
- **CLAUDE.md sin regenerar.** Line 1 (`@AGENTS.md`) ya hace el pull. Regenerar el resto del archivo es side-effect ortogonal al plan.
- **Test value bumped en formatNumber('es')** — ver "Auto-fixed Issues" abajo.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] formatNumber('es', 1234.56) NO incluye "1.234" — bumped a 1234567.89**
- **Found during:** Task 3 (check-foundations run)
- **Issue:** El plan especificaba `assert(formatNumber(1234.56, "es").includes("1.234"))`. CLDR `es` hereda `minimumGroupingDigits=2` de España, por lo que números de 4 dígitos NO triggea el thousands separator (`1234.56` → `"1234,56"`, sin punto). La aserción fallaba.
- **Fix:** Bumped el valor a `1234567.89` que sí dispara el separator: `"1.234.567,89"`. También actualicé el assertion de `en` por simetría. Agregué comentario in-line explicando el rule de CLDR para evitar regression.
- **Files modified:** `scripts/check-foundations.ts`
- **Verification:** `bun run check:foundations` exits 0 con 63 OK assertions.
- **Committed in:** `2b80a2f` (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 — bug en el test value que el planner no anticipó por CLDR es).
**Impact on plan:** Cero scope creep. Test ahora valida el invariant real (separator) sin depender de un valor edge-case.

## Issues Encountered

- TypeScript hint diagnostics ("declared but never read") aparecieron mientras los imports estaban arriba pero las assertions aún no agregadas — esperado durante el flujo edit-en-2-pasos; resueltos al agregar las assertions.

## User Setup Required

None — este plan no requiere config externo, env vars ni dashboards.

## Next Phase Readiness

Phase 3 está **completa** (12/12 plans). Lo que queda disponible para el verifier + code reviewer:

- `bun run check:foundations` → 63 OK / 0 FAIL (smoke regression de Phase 1+2+3)
- `npx tsc --noEmit` → clean
- `bun run build` → exit 0
- `bun lint` → solo warnings pre-existing de boundaries v5→v6 migration

**Para Phase 4 (auth real):** la infra de i18n queda lista. `useTranslations()` resuelve auth.* claves; `validate.fields` ya devuelve i18n keys; el switcher está esperando el topbar de Phase 9.

**Para Phase 9 (dashboard):** importar `{ LocaleSwitcher }` desde `@/modules/intl` y mountarlo en el topbar.

## Threat Flags

Nada nuevo. El threat model del plan (CSRF mitigated by Next 16 Origin check, race condition mitigated by useTransition disable, AGENTS.md doc sin internals leaks) se respetó verbatim.

## Known Stubs

None.

## Self-Check: PASSED

- `src/modules/intl/client/locale-switcher.tsx` exists ✓
- `src/modules/intl/index.ts` re-exports LocaleSwitcher ✓
- AGENTS.md tiene sección `### i18n (next-intl 4, cookie-based)` ✓
- `scripts/check-foundations.ts` tiene 22 nuevas assertions Phase 3 ✓
- Commits f9f9d61, a277a3e, 2b80a2f existen en git log ✓
- `bun run check:foundations` → 63 OK assertions ✓
- `npx tsc --noEmit` → clean ✓
- `bun run build` → clean ✓
- `bun lint` → solo pre-existing warnings ✓

---
*Phase: 03-internationalization-cookie-based-no-url-routing*
*Completed: 2026-05-26*
