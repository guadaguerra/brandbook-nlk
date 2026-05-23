---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: executing
stopped_at: Phase 2 Plan 04 complete — common.ts split into DBCommonID/CommonID/DBCommonMetadata/DBCommonEnable + legacy aliases for Wave 1-2; Wave 2 (02-05/02-06/02-07) now unblocked.
last_updated: "2026-05-23T01:33:00.991Z"
progress:
  total_phases: 11
  completed_phases: 1
  total_plans: 19
  completed_plans: 12
  percent: 63
---

# State: template-next-wolfden

**Last updated:** 2026-05-11T02:00Z

## Project Reference

- **Core value:** Convenciones tan claras y replicables que cualquier IA escribe código indistinguible del que escribiría el dueño. La métrica de éxito es la auditabilidad por inspección.
- **Type:** Scaffold reutilizable (no es un producto). Next.js 16 + React 19 + TS strict + Tailwind 4 + Bun + Mongo/Mongoose + auth custom + next-intl + Zustand + Zod.
- **PROJECT.md:** `.planning/PROJECT.md`
- **REQUIREMENTS.md:** `.planning/REQUIREMENTS.md` (85 v1 requirements)
- **ROADMAP.md:** `.planning/ROADMAP.md` (11 phases, fine granularity)
- **Research:** `.planning/research/{SUMMARY,STACK,FEATURES,ARCHITECTURE,PITFALLS}.md`
- **Codebase analysis:** `.planning/codebase/{ARCHITECTURE,CONCERNS,...}.md`

## Current Focus

**Phase:** 01-foundations-hardening — COMPLETE
**Status:** Executing Phase 2

## Current Position

Phase: 2 (Database (Mongoose)) — EXECUTING
Plan: 5 of 11

- **Milestone:** v1 (the only milestone)
- **Phase:** 02-database-mongoose (Wave 1 COMPLETE — 4/4 plans landed)
- **Plan:** 02-04-split-common-types — COMPLETE
- **Node:** none
- **Status:** Plan-complete (next: Wave 2 starts — plans 02-05 connect + 02-06 plugins + 02-07 services-upgrade can run in parallel)
- **Progress:** [██████░░░░] 63%

`[██████████] 100%`

```
[x] Phase 1  Foundations & Hardening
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
| Phases completed | 1 / 11 |
| Requirements satisfied | 11 / 85 |
| Plans completed | 12 |
| Nodes built | 0 |

### Plan Execution Log

| Phase-Plan | Name | Duration | Tasks | Files | Completed |
|-----------|------|----------|-------|-------|-----------|
| 01-01 | rename-environments | ~5min | 2 | 3 | 2026-05-11 |
| 01-02 | fix-enums | ~15min | 5 (1 verify-only) | 5 | 2026-05-10 |
| 01-03 | declare-environment-stubs | ~2min | 1 | 1 | 2026-05-11 |
| 01-04 | fix-safe-ts | ~7min | 1 | 1 | 2026-05-11 |
| 01-05 | create-proxy-placeholder | ~10min | 2 | 2 | 2026-05-11 |
| 01-07 | eslint-boundaries | ~12min | 3 | 4 | 2026-05-11 |
| 01-06 | next16-codemods | ~3min | 2 (both no-op empty commits) | 0 | 2026-05-11 |
| 01-08 | foundations-smoke-check | ~4min | 2 (+2 deviation commits) | 5 (1 new + 4 modified) | 2026-05-10 |
| 02-01 | install-deps-and-scaffold | ~3min | 3 | 8 (3 modified + 5 created) | 2026-05-23 |
| 02-02 | docker-compose-and-env-example | ~7min | 2 (+1 deviation bundled in Task 2) | 3 (1 created + 1 newly-tracked + 1 modified) | 2026-05-23 |
| 02-03 | add-db-uri-required-exception | ~1min | 1 | 1 modified | 2026-05-23 |
| 02-04 | split-common-types | ~2min | 1 | 1 modified | 2026-05-23 |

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
| Module boundary lint enforcement via `eslint-plugin-boundaries` (`boundaries/element-types: error`) | Plan 01-07 (D-18/D-19) | Codifica `src/modules/AGENTS.md` § "Reglas de comunicación". `domain → domain`, `infra → domain`, `services → modules/*` fail `bun lint`. New infra modules MUST be added to `eslint.config.mjs` `settings."boundaries/elements"` BEFORE the `src/modules/*/**` catch-all (first-match-wins glob resolution) |
| `^_` prefix convention for intentionally-unused identifiers honored repo-wide | Plan 01-07 (deviation Rule 2, absorbed from `deferred-items.md` Plan 01-05 follow-up) | `argsIgnorePattern`, `varsIgnorePattern`, `caughtErrorsIgnorePattern`, `destructuredArrayIgnorePattern` all set to `^_` on `@typescript-eslint/no-unused-vars` |
| Provider lazy-init uses `useState(() => createXStore(...))` (NOT `useRef`) | Plan 01-08 (deviation Rule 1, React 19 `react-hooks/refs`) | `useRef + if (!ref.current)` reads `.current` during render, which React 19 / React Compiler flag. `useState` lazy initializer gives identical "create once per provider" semantics without the rule violation. Documented in `src/modules/AGENTS.md` and applied to `src/modules/session/components/session-provider.tsx`. Future modules MUST follow the same pattern. |
| Phase 1 smoke check (`scripts/check-foundations.ts`) is the portable regression net until Phase 10 brings Vitest | Plan 01-08 (D-22/D-23) | Validates 20 invariants on `ExceptionCode` + `DBCollection` + `Exception.from`/`isException`. `bun run check:foundations`. Opt-in; Husky wiring deferred to Phase 11. |

### Open Questions (deferred to plan-phase research)

- **Forms-module API surface (Phase 7):** state shape, async-validation hook ergonomics, bridge ExceptionPrimitive → field errors. No canonical reference — recommend research-phase prototype.
- **Session refresh strategy (Phase 8):** v1 commit is fixed-lifetime; v2 puede agregar rolling. Documentar la decisión cuando se implemente.
- **MongoDB local dev story (Phase 2):** single-node Docker rompe transactions; decidir entre replica-set Docker o Atlas free tier; documentar en README.
- **Headless-overlay strategy (Phase 6):** in-house es el punto más probable de "relajamos la regla" si la a11y se complica.
- **React Compiler + Zustand validation (Phase 6/7):** togglear `reactCompiler: false` contra full sign-in flow para verificar re-render behavior.

### Blockers

None at roadmap level.

### Recent Decisions Log

- **2026-05-23**: Plan 02-04 complete — `src/modules/database/types/common.ts` rewritten from the original trio (`CommonID`/`CommonMetadata`/`CommonEnable`) into the canonical DB-prefixed + client-facing split: `DBCommonID = { _id: Types.ObjectId; uid: string; id: number }` (server-only, the `_id` never crosses the boundary), `CommonID = Pick<DBCommonID, "uid" | "id">` (client projection — `Pick` makes `_id`-leaks a flagged code-review event, mitigating T-02-04-02), `DBCommonMetadata` with `updatedAt: Date` non-null (Pitfall A from RESEARCH § Pattern 5 — Mongoose `timestamps: true` always populates the field), `DBCommonEnable` (renamed from `CommonEnable` for DB-prefix symmetry). Two legacy aliases (`CommonMetadata = DBCommonMetadata`, `CommonEnable = DBCommonEnable`) survive INSIDE the same file with explicit JSDoc citing Plan 02-07 as the removal owner — they keep `src/modules/database/types/user.ts` (Phase 1 mock) and its `src/modules/session/server/actions.ts` consumers compile-clean during the inter-wave window. `import type { Types } from "mongoose"` is type-only (erased by TS/SWC) — verified by `bun run build` exit 0 with no asset-size delta. Single commit `455f023` (`refactor(02-04): split common types into DB-prefixed + client-facing`, +46/-18). All 9 grep gates pass; `npx tsc --noEmit`, `bun lint` (only pre-existing v5→v6 deprecation warnings — Phase 1 known issue), `bun run check:foundations` (25/25 invariants), `bun run build` (`✓ Compiled successfully in 1538ms`) all exit 0. Zero deviations. **DB-04 and DB-05 NOT marked complete** — both close in Plan 02-07/02-08 when `DBUser` is composed and `serialize.ts` is upgraded. New repo patterns captured: (A) DB-prefixed server type + `Pick<DBT, ...>` client projection is the canonical trust-boundary shape for every entity going forward (sessions, tasks, projects, …); (B) Mongoose `timestamps: true` populates `updatedAt` non-null — types MUST reflect that (Pitfall A); (C) wave-cross legacy aliases live inside the canonical file with explicit JSDoc citing the removal plan number, never in a separate `legacy.ts`. Wave 1 of Phase 2 is now closed (4/4 plans). Wave 2 (02-05 connect + 02-06 plugins + 02-07 services-upgrade) is unblocked and can run in parallel.
- **2026-05-23**: Plan 02-03 complete — `ExceptionCode.DB_URI_REQUIRED = "DB_URI_REQUIRED"` appended to the enum in `src/services/exception.ts` after `EMAIL_TAKEN`, preceded by a two-line Spanish audit comment tagged `Phase 2 (D-25)` that names both the future consumer (`connect.ts`, plan 02-05) and the future masker (`safe.ts`, plan 02-08). One-line surgical change (`+4 -0`). Zero deviations. All four grep gates returned exactly 1; `npx tsc --noEmit`, `bun lint`, `bun run check:foundations` (20/20 invariants), `bun run build` (compiled 2.3s) all exit 0. Runtime smokes via `bun -e`: `ExceptionCode.DB_URI_REQUIRED === "DB_URI_REQUIRED"`, `Exception.isException({ code: "DB_URI_REQUIRED" }) === true` — the FOUND-01 regression invariant carries over to the new code automatically through `Object.values(ExceptionCode).includes(...)`. Single commit `4c07807` (`feat(02-03): add DB_URI_REQUIRED to ExceptionCode enum`). **DB-06 NOT marked complete** — it closes when `MONGODB_URI` is *consumed* by `connect()` in Plan 02-05, not when the throwable code is registered. New convention captured: Phase 2 enum codes form a phase-tagged audit block (same shape as FOUND-02 (D-04) block at line 14) — future plans within Phase 2 that introduce additional `DB_*` codes append under this block. The `DB_` prefix is now a contract: plan 02-08 will codify it in `SENSITIVE_PREFIXES` and any future `DB_*` code is auto-masked at the `safe()` boundary; throwers MUST keep env values and connection strings out of `Exception.details` (D-41, threat T-02-03-02). Unblocks plans 02-05 (connect throws DB_URI_REQUIRED), 02-08 (masking fixture), 02-10 (smoke-check extension).
- **2026-05-23**: Plan 02-02 complete — local-dev Mongo infra shipped. `docker-compose.yml` at repo root with `mongo:7` single-node replica set `rs0`, idempotent `try { rs.status() } catch { rs.initiate(...) }` healthcheck, `extra_hosts: host.docker.internal:host-gateway` (mandatory per RESEARCH Pattern 10 — without it the advertised replica-set member is unresolvable from the host's Mongoose driver), persistent volumes at git-ignored `./.docker/mongo/{data,config}`, no auth (D-34, dev-only — Phase 11 README will document the 27017 firewall rule), no deprecated `version:` key, `start_interval: 1s` for fast cold-start on Compose 2.20+. `docker compose config` validates without warnings. `.env.example` now tracked in git with both `NEXT_PUBLIC_APP_NAME` (preserved) and `MONGODB_URI="mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0"` — the `replicaSet=rs0` query param matches the compose `--replSet rs0` arg verbatim. **Deviation Rule 3 (blocking):** the existing `.env*` rule in `.gitignore` blocked `.env.example` from being tracked despite the comment "can opt-in for committing if needed"; fixed by adding the standard create-next-app `!.env.example` negation immediately below. Real `.env` / `.env.local` / `.env.production` stay ignored. Two task commits: `bee0514` (feat: docker-compose.yml), `a5b8ee1` (chore: .env.example + gitignore negation). `npx tsc --noEmit`, `bun lint`, `bun run build` all exit 0 (pre-existing v5→v6 boundaries deprecation warnings only — Phase 1 known issue). **DB-06 NOT marked complete** — the requirement closes when `MONGODB_URI` is *consumed* by `connect()` (Plan 02-05), not when it's documented. New repo convention captured: `.env.example` is the only env file tracked in git; the `!.env.example` exception is part of the canonical scaffold gitignore. Unblocks Plan 02-05 (connect) at smoke-test time, Plan 02-10 (seed), Plan 02-11 (smoke check), and Phase 8 transaction consumers.
- **2026-05-23**: Plan 02-01 complete — Phase 2 Wave 1 kickoff. `mongoose@^8.23.1` (resolved `8.24.0`) and `nanoid@^5` (resolved `5.1.11`) installed via `bun add`; caret on mongoose semver-blocks v9 (released Nov 2025 with breaking changes — deferred to v2 per RESEARCH § Standard Stack). `"seed": "bun run scripts/seed.ts"` registered in `package.json` ahead of plan 02-11's target file (single-concern split; the script is invokable only after 02-11 lands). Five empty barrel files scaffolded with `export {};` shape (matches `src/types/global.d.ts` pattern from Phase 1): `src/modules/database/{helpers,plugins,constants,interfaces}/index.ts` + `src/modules/database/users/populates/index.ts` — Wave 2 plans now add re-exports as single-line diffs. `.docker/` git-ignored pre-emptively for plan 02-02's docker-compose Mongo volume; `.env*` rule preserved. Three task commits: `d837889` (chore: install deps + seed script), `4971c35` (feat: scaffold barrels), `8162c51` (chore: gitignore .docker/). `bun install --frozen-lockfile`, `npx tsc --noEmit`, `bun run build`, `bun lint` all exit 0 (only pre-existing v5→v6 `boundaries` plugin deprecation warnings remain — Phase 1 known-issue). No deviations. Requirements DB-01, DB-02, DB-05, DB-06 marked complete. Unblocks parallel Wave 1 plans 02-02 (docker-compose + .env.example), 02-03 (DB_URI_REQUIRED ExceptionCode), 02-04 (split common types) and downstream Wave 2 plans 02-05/02-06.
- **2026-05-10**: Plan 01-08 complete — Phase 1 closed. `scripts/check-foundations.ts` (70 LOC) runs via `bun run check:foundations`, validates 20 invariants on `ExceptionCode` + `DBCollection` + `Exception.from`/`isException` + the 9 FOUND-02 codes, emits 20 `OK:` lines + `All foundations checks passed.`, exits 0. `package.json` registers `"check:foundations": "bun run scripts/check-foundations.ts"`. **Deviation Rule 1 (auto-fix bugs)**: the 4 pre-existing lint errors flagged in `deferred-items.md` as "Plan 01-08 territory" (session-provider `react-hooks/refs` x2, `serialize.ts` `any`, `validate.ts` `any`) had to be resolved here because Task 2's `<acceptance_criteria>` requires `bun lint` exits 0 and the plan action explicitly says "discriminar y fixear". The `react-hooks/refs` fix migrated the provider lazy-init pattern from `useRef + if (!ref.current)` to `useState(() => createXStore(...))` — the React 19 / React Compiler treats `.current` reads during render as errors. The pattern migration is documented in `src/modules/AGENTS.md` (canonical example + closing checklist + a "Por qué `useState` y no `useRef`" note). Both `any → unknown` fixes are mechanical strict-mode cleanups with no behavior change. Four task commits: `8b5054d` (feat: script), `b217b33` (chore: npm entry), `68b58bb` (fix: lint cleanup), `3c35237` (docs: AGENTS provider pattern). `bun run check:foundations`, `bun lint`, `npx tsc --noEmit`, `bun run build` all exit 0. The two `boundaries v5→v6` deprecation warnings (`element-types` rule renamed, legacy selector syntax) remain — out of scope per Plan 01-07; track for v2 cleanup. New repo convention captured: every module provider uses `useState` lazy initializer.
- **2026-05-11**: Plan 01-06 complete — both official Next 16 codemods executed, zero file modifications, two dedicated audit-trail commits (`90d28b5`, `dd99ea4`). `next-async-request-api` processed 27 files with 0 modifications (codebase has no sync `cookies()`/`headers()`/`params`/`searchParams` call sites yet — pre-codemod sweep was already empty, so the codemod was a confirmation of clean baseline). **Deviation Rule 3 (blocking)**: the plan's documented `npx @next/codemod@latest upgrade .` invocation is wrong — `upgrade` is a sub-command that takes a Next.js version revision as positional argument (not a path) and defaults to `minor`, which would bump 16.2.6 and violate CLAUDE.md "versiones congeladas en este v1". Fixed by invoking `npx @next/codemod@latest upgrade 16.2.6` — pins to current version, returns "already on target", zero modifications, zero prompts. **Deviation Rule 2 (missing critical)**: with `upgrade` being a no-op when already on-target, also ran `npx @next/codemod@latest middleware-to-proxy .` (the other canonical Next 16 transform per PITFALLS.md Pitfall 6) — processed 27 files, 0 modifications, `src/proxy.ts` survived intact, no `middleware.ts` rebrote. Both deviations bundled into Task 2 commit. D-16 manual sweep `grep -rn 'cookies()|headers()|searchParams.|params.' src/ | grep -v await` returned 0 hits. `bun build` exit 0 with zero Next 16 async-API or middleware deprecation warnings; `npx tsc --noEmit` exit 0. `bun lint` 4 pre-existing errors remain documented in `deferred-items.md` → Plan 01-08 territory. New repo convention: future Next 16.x patch bumps go via `npx @next/codemod@latest upgrade <newVersion>` (only when owner approves the bump) — the pattern is documented for the planner. FOUND-05 satisfied.
- **2026-05-11**: Plan 01-07 complete — `eslint-plugin-boundaries@6.0.2` installed; `eslint.config.mjs` extended with the D-18 element categorization (7 infra patterns + domain catch-all + 3 transversal + 2 app entries; infra patterns ordered BEFORE the catch-all per first-match-wins) and D-19 rules (`boundaries/element-types: error` with `default: disallow`; `domain → domain` and `infra → domain` denied; `services → modules/*` denied; `app → *` allowed). `src/proxy.ts` classified as `app` (same composition role as `src/app/layout.tsx`). `scripts/**` added to globalIgnores so Plan 01-08 smoke check can sit there. **Deviation Rule 2 (auto-add missing critical):** added `argsIgnorePattern: '^_'` (plus matching vars/caught/destructured patterns) to `@typescript-eslint/no-unused-vars` in a dedicated flat-config block — absorbs the deferred warning from Plan 01-05 (`_request` in `src/proxy.ts:20`) that `deferred-items.md` explicitly mapped to this plan. **Known issue:** v6 deprecation warnings on every lint run (`boundaries/element-types` renamed to `boundaries/dependencies` in v6, legacy selector syntax detected). Both are warnings only; functionality intact. Kept the legacy rule name because the plan's literal must-haves require it; migration is a follow-up for a later plan that touches `eslint.config.mjs`. AGENTS.md gained a new subsection "Module boundaries (enforcement automático)" under "Patrones obligatorios" pointing future contributors to `eslint.config.mjs` and reminding them to add new infra modules BEFORE the catch-all. Three task commits: `68980cf` (chore: install plugin), `9811cb7` (feat: boundaries config + unused-vars override), `96959b1` (docs: AGENTS.md update). `bun install --frozen-lockfile`, `npx tsc --noEmit`, `bun run build` all exit 0. `bun lint` exits 1 with 4 pre-existing errors (no boundaries errors, no unused-vars warnings) — the 4 errors are documented out-of-scope in `deferred-items.md`, mapped to Plan 01-08. FOUND-06 satisfied. New convention captured for the codebase: every new infra-style module (theme, intl, toast, email, upload, notifications, analytics, …) MUST be inserted into `eslint.config.mjs` `settings."boundaries/elements"` BEFORE the `src/modules/*/**` catch-all on the same commit that creates it — otherwise it falls into `domain` and CANNOT be imported by anyone.
- **2026-05-11**: Plan 01-05 complete — `src/proxy.ts` created as a Next 16 file-convention placeholder. Named export `proxy(_request: NextRequest)` returning `NextResponse.next()`; Node.js default runtime; no `runtime` export (Next 16 throws if declared, verified verbatim against `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:215-225`); no matcher (runs for all requests in Phase 1); no native-crypto imports. **Overrode CONTEXT.md D-13.** D-13 stipulated `export const runtime = "nodejs"` — invalid in Next 16. Plan applied PATTERNS.md Shape A (named export, no `runtime`); override is documented in the plan's `<objective>` block and recorded permanently in `01-05-create-proxy-placeholder-SUMMARY.md` `key-decisions[0]`. AGENTS.md gained a new subsection `src/proxy.ts (Next 16 — antes middleware.ts)` documenting the contract (named export rule, runtime prohibition, ban on heavy-native imports like `@node-rs/argon2`/`bcrypt`/`sharp`, and Phase 3/5 lifecycle). `bun run build` output now shows `ƒ Proxy (Middleware)` — Next 16 correctly registers the proxy route. Zero deprecation warnings about `middleware.ts`; zero errors about `runtime` config. New convention established for the codebase: Next file conventions live under `src/` next to `app/`, never at repo root; named exports only; never declare `runtime` in proxy.ts. Lint warning `_request is defined but never used` deferred to plan 01-07 (ESLint config update will add `argsIgnorePattern: '^_'`). FOUND-04 satisfied. Two task commits: `7d14f98` (`feat(01-05): create src/proxy.ts`) and `ae0bbab` (`docs(01-05): document src/proxy.ts convention in AGENTS.md`).
- **2026-05-11**: Plan 01-04 complete — `src/services/safe.ts` rewritten with `unstable_rethrow` from `next/navigation` (override of D-09; PATTERNS.md "Critical correction" prevailed). **Closes a Critical Next 16 bug:** pre-fix, the digest check `digest.startsWith("NEXT_NOT_FOUND")` was looking for a prefix that no longer exists — Next 16 emits `NEXT_HTTP_ERROR_FALLBACK` for `notFound()` / `forbidden()` / `unauthorized()` (verified against `node_modules/next/dist/client/components/http-access-fallback/http-access-fallback.d.ts:6` and `redirect-error.d.ts:2`). Pre-fix, every `notFound()` thrown inside a `safe()`-wrapped action was silently captured and returned as `[ExceptionPrimitive, null]`, never reaching Next's 404 page. **D-21 satisfied (cero `any` in `safe.ts`):** `SafeFn<T>` constraint now `(...args: never[]) => unknown` (the plan's verbatim `unknown[]` target was contravariantly incompatible with concrete consumer signatures — auto-fixed via Rule 1; `never[]` is the canonical TS strict-mode "any callable" pattern). Helper `isNextNavigationError` and `(error as any).digest` cast both deleted. Local `Awaited<T>` renamed to `AwaitedResult<T>` to avoid shadowing the TS 4.5+ built-in. Public signature `safe<T extends SafeFn<T>>(fn: T)` and `SafeResult<T>` unchanged → `git diff --stat src/modules/` empty, all 7 consumer call sites typecheck without modification. `npx tsc --noEmit` exits 0; `bun run build` exits 0. `safe.ts` lint clean (3 errors eliminated). 4 lint errors remain project-wide (session-provider.tsx × 2 pending Phase 6/7; serialize.ts × 1 deferred per CONCERNS.md; validate.ts × 1 queued for later 01-xx plan) — all pre-existing and out-of-scope. FOUND-07 satisfied. Single task commit `355d0a5`. New convention captured for the codebase: in `safe()` (and any future similar wrapper) call `unstable_rethrow(error)` at the top of the catch — this propagates redirect/notFound/forbidden/unauthorized + dynamic bailouts in one line.
- **2026-05-11**: Plan 01-03 complete — 5 env var stubs (`MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`, `THEME_STORAGE`) declared in `src/constants/environments.ts` following the established `export const X = process.env.X` shape. No throw, no default, no validation — D-14 explicitly defers that policy to the consumer phases (Phase 2 may throw on missing `MONGODB_URI`; Phase 8 on `SESSION_SECRET`; Phase 5 may default `EMAIL_DRIVER`/`UPLOAD_DRIVER` to `"mock"`). THEME_STORAGE kept in `environments.ts` (not promoted to `index.ts`) because it's an env-driven cookie name; `index.ts` is reserved for derived constants. `LOCALE_STORAGE` deliberately NOT added (CONTEXT.md D-14 omits it; spec discipline). Single-source `process.env` invariant preserved (`grep -rn 'process.env' src/` still shows hits exclusively inside `environments.ts`). `npx tsc --noEmit` and `bun run build` exit `0`. The 7 pre-existing lint errors remain out-of-scope (Plan 01-04 territory).
- **2026-05-10**: Plan 01-02 complete — `ExceptionCode` and `DBCollection` rewritten as real co-located TypeScript enums (D-01..08). Ambient `declare enum` removed from `src/types/global.d.ts`. 9 new ExceptionCode entries added (FOUND-02). AGENTS.md / CLAUDE.md updated to retire the "ambient enums sin import" convention (D-03). Constructor signature kept as `ExceptionCode | keyof typeof ExceptionCode` for string-literal compat — zero call-site modifications outside the 3 files in scope. `tsc --noEmit` and `bun build` exit 0. Runtime smoke (via `bun -e`): `Object.values(ExceptionCode).length === 19`; `DBCollection.USERS === "users"`; `Exception.isException({ code: "USER_NOT_FOUND" }) === true`; `Exception.from({ code, status }).code === "USER_NOT_FOUND"`. Pitfall 1 (silent-undefined bracket lookup) closed. The 5 pre-existing lint errors documented in 01-01's summary remain (out-of-scope, Plan 01-04 territory). FOUND-01 + FOUND-02 satisfied.
- **2026-05-11**: Plan 01-01 complete — `src/constants/enviroments.ts` renamed to `src/constants/environments.ts` via `git mv` (history preserved), both importers updated. Zero `enviroments` references remain in `src/`. `npx tsc --noEmit` and `bun run build` exit 0. Pre-existing lint failures in `safe.ts`/`serialize.ts`/`validate.ts:14`/`session-provider.tsx` are documented and out-of-scope (addressed by Plans 01-04 and later). FOUND-03 satisfied.
- **2026-05-10**: Roadmap created with 11 phases (fine granularity). 85/85 v1 requirements mapped. UI primitives split across two phases (Phase 6 = stateless primitives + toast; Phase 7 = form-aware fields + form system) to avoid a single oversized UI phase.
- **2026-05-10**: SUMMARY.md's Phase 2 step "mover `src/app/*` a `src/app/[locale]/*`" descartado — user constraint: i18n sin URL routing. `src/app/` no se reorganiza.
- **2026-05-10**: Adapters consolidados en una sola phase temprana (Phase 5) en lugar de spread entre phases para que email mock esté disponible antes de Phase 8 (Auth) y upload mock antes de Phase 9 (Settings).

## Session Continuity

- **Next command:** Continue Phase 2 — Wave 2 starts. Plans 02-05 (connect + define-model), 02-06 (plugins + constants), and 02-07 (services-upgrade — serialize.ts + masking) can run in parallel; all three consume the DB-prefixed types introduced in 02-04.
- **Last command:** Executed Plan 02-04-split-common-types.
- **Awaiting:** None. Plan 02-04 landed clean — `DBCommonID`/`CommonID`/`DBCommonMetadata`/`DBCommonEnable` ready for Plan 02-05's User schema, Plan 02-06's plugins, and Plan 02-07's serialize/masking upgrade.
- **Last session:** 2026-05-23T01:32:42.024Z
- **Stopped at:** Phase 2 Plan 04 complete — common.ts split into DBCommonID/CommonID/DBCommonMetadata/DBCommonEnable + legacy aliases for Wave 1-2; Wave 2 (02-05/02-06/02-07) now unblocked.

---

*State initialized: 2026-05-10*
