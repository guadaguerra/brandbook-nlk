---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: executing
stopped_at: Plan 01-03 complete; Wave 2 still has Plan 01-04 (fix-safe-ts) remaining.
last_updated: "2026-05-11T01:32:12Z"
progress:
  total_phases: 11
  completed_phases: 0
  total_plans: 8
  completed_plans: 3
  percent: 38
---

# State: template-next-wolfden

**Last updated:** 2026-05-11T01:32Z

## Project Reference

- **Core value:** Convenciones tan claras y replicables que cualquier IA escribe código indistinguible del que escribiría el dueño. La métrica de éxito es la auditabilidad por inspección.
- **Type:** Scaffold reutilizable (no es un producto). Next.js 16 + React 19 + TS strict + Tailwind 4 + Bun + Mongo/Mongoose + auth custom + next-intl + Zustand + Zod.
- **PROJECT.md:** `.planning/PROJECT.md`
- **REQUIREMENTS.md:** `.planning/REQUIREMENTS.md` (85 v1 requirements)
- **ROADMAP.md:** `.planning/ROADMAP.md` (11 phases, fine granularity)
- **Research:** `.planning/research/{SUMMARY,STACK,FEATURES,ARCHITECTURE,PITFALLS}.md`
- **Codebase analysis:** `.planning/codebase/{ARCHITECTURE,CONCERNS,...}.md`

## Current Focus

**Phase:** — (none — roadmap just created)
**Status:** Executing Phase 1

## Current Position

Phase: 1 (Foundations & Hardening) — EXECUTING
Plan: 4 of 8 (next: 01-04-fix-safe-ts — Wave 2 final)

- **Milestone:** v1 (the only milestone)
- **Phase:** 01-foundations-hardening (Wave 1 complete; Wave 2 in progress: 01-02 + 01-03 done, 01-04 unblocked)
- **Plan:** 01-03-declare-environment-stubs — COMPLETE
- **Node:** none
- **Status:** Executing
- **Progress:** 0 / 11 phases complete · 3 / 85 v1 requirements implemented (FOUND-01, FOUND-02, FOUND-03) · 3 / 8 plans complete

`[████░░░░░░] 38%`

```
[ ] Phase 1  Foundations & Hardening
[ ] Phase 2  Database (Mongoose)
[ ] Phase 3  Internationalization
[ ] Phase 4  Theming
[ ] Phase 5  Adapters & Observability Hooks
[ ] Phase 6  UI Primitives & Toast
[ ] Phase 7  Forms + Form Fields
[ ] Phase 8  Authentication (server side)
[ ] Phase 9  Pages, Layouts & Templates
[ ] Phase 10 Testing
[ ] Phase 11 DevX + SEO + Security + Observability
```

## Performance Metrics

| Metric | Value |
|--------|-------|
| Phases completed | 0 / 11 |
| Requirements satisfied | 3 / 85 |
| Plans completed | 3 |
| Nodes built | 0 |

### Plan Execution Log

| Phase-Plan | Name | Duration | Tasks | Files | Completed |
|-----------|------|----------|-------|-------|-----------|
| 01-01 | rename-environments | ~5min | 2 | 3 | 2026-05-11 |
| 01-02 | fix-enums | ~15min | 5 (1 verify-only) | 5 | 2026-05-10 |
| 01-03 | declare-environment-stubs | ~2min | 1 | 1 | 2026-05-11 |

## Accumulated Context

### Key Decisions (project-wide, frozen at init)

| Decision | Source | Notes |
|----------|--------|-------|
| Stack completo opinado (batteries-included) | PROJECT.md | Each adapter point uses adapter pattern, not vendor SDKs |
| MongoDB + Mongoose como DB real | PROJECT.md | DBCollection enum + serializer ya encajan con Mongo |
| Auth custom (cookie + argon2id + jose JWT) | PROJECT.md | Zero vendor lock-in; no NextAuth/Lucia/Better-Auth |
| next-intl SIN URL routing | User constraint at roadmap creation | Cookie + Accept-Language only; `/[locale]/` segment **prohibido** |
| Forms propios con Zustand | PROJECT.md | No react-hook-form |
| UI primitives propios | PROJECT.md | No shadcn / Radix-as-dep / cva |
| Adapter pattern para email/upload/error-tracking | PROJECT.md | Default mocks logueando vía Logger |
| Sin background jobs en v1 | PROJECT.md | Diferido a v2 |
| Sin GitHub Actions CI en v1 | PROJECT.md | Cada proyecto consumidor define su pipeline |
| Vitest + Playwright como stack de testing | PROJECT.md | mongodb-memory-server para E2E isolation |
| Kebab-case en nombres de archivos/carpetas | PROJECT.md | Identifiers siguen camelCase |
| Sin `useUser()`/`useOptionalUser()` hooks en v1 | User constraint at roadmap creation | Session se pasa via props desde server components |
| Sin session refresh rolling en v1 | User constraint at roadmap creation | Fixed-lifetime tokens; diferido a v2 |
| Sin layout público/landing en v1 | User constraint at roadmap creation | Auth pages tienen layout minimal; dashboard es el main layout autenticado |
| Domain enums import-explicit (no ambient `declare enum`) | Plan 01-02 (D-03) | `ExceptionCode` en `src/services/exception.ts`, `DBCollection` en `src/modules/database/index.ts`. Convención retirada: "ambient enums sin import" |
| Constructor de `Exception` acepta `ExceptionCode \| keyof typeof ExceptionCode` | Plan 01-02 (planner discretion) | Preserva ergonomía de string literals en call sites existentes. Conservar a menos que Phase 8 fuerce cambio |

### Open Questions (deferred to plan-phase research)

- **Forms-module API surface (Phase 7):** state shape, async-validation hook ergonomics, bridge ExceptionPrimitive → field errors. No canonical reference — recommend research-phase prototype.
- **Session refresh strategy (Phase 8):** v1 commit is fixed-lifetime; v2 puede agregar rolling. Documentar la decisión cuando se implemente.
- **MongoDB local dev story (Phase 2):** single-node Docker rompe transactions; decidir entre replica-set Docker o Atlas free tier; documentar en README.
- **Headless-overlay strategy (Phase 6):** in-house es el punto más probable de "relajamos la regla" si la a11y se complica.
- **React Compiler + Zustand validation (Phase 6/7):** togglear `reactCompiler: false` contra full sign-in flow para verificar re-render behavior.

### Blockers

None at roadmap level.

### Recent Decisions Log

- **2026-05-11**: Plan 01-03 complete — 5 env var stubs (`MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`, `THEME_STORAGE`) declared in `src/constants/environments.ts` following the established `export const X = process.env.X` shape. No throw, no default, no validation — D-14 explicitly defers that policy to the consumer phases (Phase 2 may throw on missing `MONGODB_URI`; Phase 8 on `SESSION_SECRET`; Phase 5 may default `EMAIL_DRIVER`/`UPLOAD_DRIVER` to `"mock"`). THEME_STORAGE kept in `environments.ts` (not promoted to `index.ts`) because it's an env-driven cookie name; `index.ts` is reserved for derived constants. `LOCALE_STORAGE` deliberately NOT added (CONTEXT.md D-14 omits it; spec discipline). Single-source `process.env` invariant preserved (`grep -rn 'process.env' src/` still shows hits exclusively inside `environments.ts`). `npx tsc --noEmit` and `bun run build` exit `0`. The 7 pre-existing lint errors remain out-of-scope (Plan 01-04 territory).
- **2026-05-10**: Plan 01-02 complete — `ExceptionCode` and `DBCollection` rewritten as real co-located TypeScript enums (D-01..08). Ambient `declare enum` removed from `src/types/global.d.ts`. 9 new ExceptionCode entries added (FOUND-02). AGENTS.md / CLAUDE.md updated to retire the "ambient enums sin import" convention (D-03). Constructor signature kept as `ExceptionCode | keyof typeof ExceptionCode` for string-literal compat — zero call-site modifications outside the 3 files in scope. `tsc --noEmit` and `bun build` exit 0. Runtime smoke (via `bun -e`): `Object.values(ExceptionCode).length === 19`; `DBCollection.USERS === "users"`; `Exception.isException({ code: "USER_NOT_FOUND" }) === true`; `Exception.from({ code, status }).code === "USER_NOT_FOUND"`. Pitfall 1 (silent-undefined bracket lookup) closed. The 5 pre-existing lint errors documented in 01-01's summary remain (out-of-scope, Plan 01-04 territory). FOUND-01 + FOUND-02 satisfied.
- **2026-05-11**: Plan 01-01 complete — `src/constants/enviroments.ts` renamed to `src/constants/environments.ts` via `git mv` (history preserved), both importers updated. Zero `enviroments` references remain in `src/`. `npx tsc --noEmit` and `bun run build` exit 0. Pre-existing lint failures in `safe.ts`/`serialize.ts`/`validate.ts:14`/`session-provider.tsx` are documented and out-of-scope (addressed by Plans 01-04 and later). FOUND-03 satisfied.
- **2026-05-10**: Roadmap created with 11 phases (fine granularity). 85/85 v1 requirements mapped. UI primitives split across two phases (Phase 6 = stateless primitives + toast; Phase 7 = form-aware fields + form system) to avoid a single oversized UI phase.
- **2026-05-10**: SUMMARY.md's Phase 2 step "mover `src/app/*` a `src/app/[locale]/*`" descartado — user constraint: i18n sin URL routing. `src/app/` no se reorganiza.
- **2026-05-10**: Adapters consolidados en una sola phase temprana (Phase 5) en lugar de spread entre phases para que email mock esté disponible antes de Phase 8 (Auth) y upload mock antes de Phase 9 (Settings).

## Session Continuity

- **Next command:** `/gsd-execute-phase 01` (resume — Wave 2 remaining: 01-04)
- **Last command:** Executed Plan 01-03-declare-environment-stubs
- **Awaiting:** None — Wave 2 plan 01-04 (fix-safe-ts) is the last in this wave. Wave 3 (01-05) is blocked on 01-04 completion.
- **Last session:** 2026-05-11T01:32:12Z — Completed Plan 01-03.
- **Stopped at:** Plan 01-03 complete; ready for Plan 01-04 (the last Wave 2 plan).

---

*State initialized: 2026-05-10*
