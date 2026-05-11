---
phase: 01-foundations-hardening
plan: 07
subsystem: infra
tags: [eslint, eslint-plugin-boundaries, lint, module-boundaries, architecture, governance]

# Dependency graph
requires:
  - phase: 01-foundations-hardening
    provides: "Plan 01-02 (foundation primitives) and Plan 01-04 (safe.ts) — the codebase under boundary enforcement"
  - phase: 01-foundations-hardening
    provides: "Plan 01-05 (src/proxy.ts created — entry point classified as `app` by the boundaries config)"
provides:
  - "`eslint-plugin-boundaries@^6.0.2` installed as devDependency"
  - "`eslint.config.mjs` extended with `boundaries/element-types` rule covering all 6 categories (infra, domain, services, app, constants, types) per D-18/D-19"
  - "7 infra patterns declared BEFORE the domain catch-all so first-match-wins glob resolution classifies correctly"
  - "`src/proxy.ts` classified as `app` (entry point — same composition role as `src/app/layout.tsx`)"
  - "`scripts/**` added to globalIgnores so Plan 01-08 smoke check can import infra+services without tripping boundaries"
  - "`@typescript-eslint/no-unused-vars` honors `^_` prefix convention (fixes the deferred `_request` warning from Plan 01-05)"
  - "AGENTS.md documents the machine-side enforcement and points to `eslint.config.mjs` as the source of truth"
affects: [01-08-foundations-smoke-check, future-domain-modules, phase-02-mongoose, phase-03-i18n, phase-04-theme, phase-05-observability, phase-08-auth-real]

# Tech tracking
tech-stack:
  added: ["eslint-plugin-boundaries@6.0.2"]
  patterns:
    - "Machine-side enforcement of `src/modules/AGENTS.md` § 'Reglas de comunicación' (was convention-only)"
    - "Infra modules enumerated explicitly in `eslint.config.mjs`; new infra modules MUST be inserted BEFORE the `src/modules/*/**` catch-all"
    - "Single ESLint flat-config block per concern (boundaries, unused-vars override, globalIgnores) for readability"
    - "`_prefix` convention for intentionally unused args/vars/caught-errors honored via `argsIgnorePattern: '^_'`"

key-files:
  created: []
  modified:
    - "package.json — eslint-plugin-boundaries added to devDependencies (caret range, alphabetical order)"
    - "bun.lock — lockfile updated"
    - "eslint.config.mjs — boundaries plugin imported and configured; unused-vars override added; scripts/** ignored"
    - "AGENTS.md — new subsection 'Module boundaries (enforcement automático)' under 'Patrones obligatorios'"

key-decisions:
  - "Plugin resolved to v6.0.2 (plan was written assuming v5). v6 emits deprecation warnings for `boundaries/element-types` (renamed to `boundaries/dependencies` in v6) but the legacy rule name still works. Kept the rule name as `boundaries/element-types` because (a) the plan's must-haves require that literal rule name, (b) the legacy syntax is fully functional in v6, and (c) migration to the new rule + object-based selectors is a follow-up listed below."
  - "Classified `src/proxy.ts` as `app` (not a separate `proxy` element type) — it's an entry point with the same composition role as `src/app/layout.tsx`, and 'app allows everything' covers all valid imports it may need."
  - "Added `argsIgnorePattern: '^_'` to `@typescript-eslint/no-unused-vars` in the same plan (not deferred to Plan 01-08) because the lint config was already being touched and the change is small + isolated. Resolves the deferred warning from Plan 01-05."
  - "Did NOT install `eslint-import-resolver-typescript` or `eslint-plugin-import` — boundaries plugin works without a custom resolver for our path alias (`@/*` already configured in tsconfig.json)."
  - "Did NOT touch `src/modules/AGENTS.md` — that remains the human-readable spec; AGENTS.md (top-level) now references it from a new section that documents the machine enforcement."

patterns-established:
  - "Module boundary lint enforcement: ANY new domain module that imports another domain module fails `bun lint` automatically (CI/pre-commit catches it before merge)."
  - "Infra-module-registration pattern: when adding a new infra module (theme, intl, toast, email, upload, notifications, analytics, …) the contributor MUST add a `{ type: 'infra', pattern: 'src/modules/<name>/**' }` entry in `eslint.config.mjs` BEFORE the `src/modules/*/**` catch-all. If they don't, the new module is classified as `domain` and CANNOT be imported by anyone — a fail-closed default."
  - "_prefix convention for intentionally unused identifiers (args, vars, caught errors, destructured array elements) — honored repo-wide via the unused-vars rule override."

requirements-completed: [FOUND-06]

# Metrics
duration: ~12min
completed: 2026-05-11
---

# Phase 01 Plan 07: ESLint Boundaries Summary

**Machine-side enforcement of module isolation rules (`domain → domain`, `infra → domain`, `services → modules/*` all denied) via `eslint-plugin-boundaries@6` configured directly in the flat config.**

## Performance

- **Duration:** ~12 min
- **Started:** 2026-05-11T01:42Z
- **Completed:** 2026-05-11T01:54Z
- **Tasks:** 3
- **Files modified:** 4 (package.json, bun.lock, eslint.config.mjs, AGENTS.md)

## Accomplishments
- `eslint-plugin-boundaries` installed (`^6.0.2`) with `next` 16.2.6 and `react` 19.2.4 pins untouched.
- Six element categories declared in `eslint.config.mjs` with 7 infra patterns ordered BEFORE the domain catch-all so first-match-wins glob resolution works correctly.
- Boundaries rules from D-19 codified verbatim: `domain → domain` denied, `infra → domain` denied, `services → modules/*` denied; `app` composes everything; `constants` and `types` are leaves.
- `_request` warning in `src/proxy.ts:20` resolved by adding `argsIgnorePattern: '^_'` to the unused-vars rule (deferred item from Plan 01-05 absorbed here while the lint config was already in scope).
- AGENTS.md top-level now points to the machine enforcement, telling future contributors how to keep `eslint.config.mjs` in sync when adding infra modules.

## Task Commits

Each task was committed atomically:

1. **Task 1: Install eslint-plugin-boundaries** — `68980cf` (chore)
2. **Task 2: Extend eslint.config.mjs with boundaries plugin + element types + rules** — `9811cb7` (feat)
3. **Task 3: Document the boundaries enforcement in AGENTS.md** — `96959b1` (docs)

**Plan metadata:** pending (this commit, after SUMMARY/STATE/ROADMAP writes).

## Files Created/Modified
- `package.json` — added `"eslint-plugin-boundaries": "^6.0.2"` to `devDependencies` (alphabetical, between `eslint-config-next` and `tailwindcss`).
- `bun.lock` — updated by `bun add -D`.
- `eslint.config.mjs` — three additions: (1) `import boundaries from "eslint-plugin-boundaries";`, (2) new flat-config block with `plugins`, `settings.boundaries/elements` (14 entries: 7 infra + 1 domain catch-all + 3 transversal + 2 app), and `rules.boundaries/element-types`, (3) separate flat-config block overriding `@typescript-eslint/no-unused-vars` to honor `^_` prefix, (4) `"scripts/**"` added to globalIgnores.
- `AGENTS.md` — new subsection "Module boundaries (enforcement automático)" inserted under "Patrones obligatorios" right after "Acceso a datos".

## Decisions Made
- **v6 plugin, legacy rule name retained.** `bun add` resolved `eslint-plugin-boundaries@6.0.2`. v6 deprecated `boundaries/element-types` in favor of `boundaries/dependencies` (with object-based selectors). The plan's must-haves require the literal rule name `boundaries/element-types`; that rule still works in v6 (only warns). Migration to `boundaries/dependencies` is a small follow-up — see "Deferred Issues" below.
- **`src/proxy.ts` classified as `app`.** Same composition role as `src/app/layout.tsx`. "app allows everything" covers any imports a future `proxy.ts` may need (i18n in Phase 3, correlation-id in Phase 5).
- **`scripts/**` added to globalIgnores.** Plan 01-08's smoke check will live in `scripts/` and imports from `@/modules/database` (infra) + `@/services/exception` (services). Ignoring the path avoids forcing Plan 08 to coordinate with this plan; the smoke check is dev tooling, not production code.
- **No new resolver installed.** `eslint-plugin-boundaries` resolves the `@/*` path alias correctly via the default ESLint module resolution + `tsconfig.json` `paths` (verified empirically — `bun lint` runs without resolver errors).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] Added `argsIgnorePattern: "^_"` to `@typescript-eslint/no-unused-vars`**
- **Found during:** Task 2 (extend eslint.config.mjs).
- **Issue:** `deferred-items.md` mapped this to Plan 01-07 ("already in scope for ESLint config changes"). The warning at `src/proxy.ts:20` (`_request`) is the canonical case for the `_prefix` TS convention; without this rule override, the warning persists every `bun lint` run, eroding the audit-by-inspection promise of the template.
- **Fix:** Added a dedicated flat-config block overriding `@typescript-eslint/no-unused-vars` with `argsIgnorePattern: "^_"`, `varsIgnorePattern: "^_"`, `caughtErrorsIgnorePattern: "^_"`, `destructuredArrayIgnorePattern: "^_"`. Covers all four kinds of intentionally-unused identifiers the convention applies to.
- **Files modified:** `eslint.config.mjs`.
- **Verification:** Pre-change `bun lint` reported 4 errors + **1 warning** (`_request is defined but never used`). Post-change `bun lint` reports 4 errors + **0 warnings**.
- **Committed in:** `9811cb7` (Task 2 commit).

---

**Total deviations:** 1 auto-fixed (Rule 2 — auto-add missing critical functionality, explicitly mapped to this plan by deferred-items.md).
**Impact on plan:** The fix is single-line scope, lives in the same file Task 2 was already editing, and closes a follow-up the previous plan deferred to this plan. No scope creep.

## Issues Encountered
- **Plugin v6 deprecation warnings.** `bun add` resolved v6.0.2 (plan was written assuming v5). v6 emits two stderr warnings on every `eslint` run: (1) `Rule name "boundaries/element-types" is deprecated. Use "boundaries/dependencies" instead.`, (2) `Detected legacy selector syntax in 6 rule(s) at indices: 0, 1, 2, 3, 4, 5. Consider migrating to object-based selectors.` Both are warnings, not errors; the rule fires and the boundaries enforcement is fully functional. **Resolution:** kept the legacy rule name per the plan's literal must-haves; the migration to `boundaries/dependencies` + object-based selectors is recorded as a follow-up (see "Deferred Issues") so a later phase can absorb it together with any other ESLint config cleanups.

## Deferred Issues

- **Migrate `boundaries/element-types` → `boundaries/dependencies` and the legacy selector syntax → object-based selectors.** Plugin v6 deprecation warnings on every lint run. Reference: https://www.jsboundaries.dev/docs/releases/migration-guides/v5-to-v6/. **Owner:** any later plan that touches `eslint.config.mjs` (e.g., Phase 11 DevX hardening or a future "lint config cleanup" plan).
- **Pre-existing lint errors in `src/services/serialize.ts:35` and `src/services/validate.ts:14` (both `@typescript-eslint/no-explicit-any`) and `src/modules/session/components/session-provider.tsx:14,16` (`react-hooks/refs`).** Confirmed pre-existing (mapped in `.planning/phases/01-foundations-hardening/deferred-items.md` to Plan 01-08). Out of scope for Plan 01-07. **Owner:** Plan 01-08 (foundations smoke check) is responsible for either fixing them or documenting the baseline before its smoke check passes.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- **Plan 01-08 unblocked.** Wave 4 prerequisites for the smoke check are complete: `scripts/**` is ignored by both lint and boundaries; the smoke check can sit in `scripts/check-foundations.ts` without coordination with this plan.
- **Boundary enforcement live.** Any subsequent phase that adds a new domain module (Phase 8 auth-real, Phase 9 tasks/projects, etc.) will fail `bun lint` if it tries to cross-import another domain module — exactly the audit-by-inspection guardrail the template's core value requires.
- **Reminder for future infra-module adders (Phase 3 intl, Phase 4 theme, Phase 5 email/upload).** Add `{ type: "infra", pattern: "src/modules/<name>/**" }` to `eslint.config.mjs` `settings."boundaries/elements"` BEFORE the `src/modules/*/**` catch-all when each module lands. AGENTS.md now reminds them of this.

## Self-Check: PASSED

- `package.json` lists `"eslint-plugin-boundaries": "^6.0.2"` — FOUND.
- `node_modules/eslint-plugin-boundaries/package.json` — FOUND.
- `eslint.config.mjs` line `import boundaries from "eslint-plugin-boundaries";` — FOUND.
- `eslint.config.mjs` rule `"boundaries/element-types"` — FOUND.
- `eslint.config.mjs` 7 infra patterns (`database`, `session`, `intl`, `theme`, `toast`, `email`, `upload`) — FOUND.
- `eslint.config.mjs` domain catch-all (`src/modules/*/**`) — FOUND, and ordered AFTER all 7 infra patterns (verified by `awk` test).
- `eslint.config.mjs` `pattern: "src/proxy.ts"` (app classification) — FOUND.
- `eslint.config.mjs` `"scripts/**"` in globalIgnores — FOUND.
- `eslint.config.mjs` `argsIgnorePattern: "^_"` in unused-vars rule — FOUND.
- AGENTS.md subsection "Module boundaries (enforcement automático)" — FOUND.
- `bun install --frozen-lockfile` — exit 0.
- `npx tsc --noEmit` — exit 0.
- `bun run build` — exit 0 (compiled successfully in 2.4s, all 4 pages generated).
- `bun lint` — exit 1 with 4 errors + 0 warnings (the 4 errors are pre-existing and documented in `deferred-items.md` as out-of-scope for this plan, in scope for Plan 01-08; success criteria explicitly allows this).
- Pinned versions preserved: `"next": "16.2.6"`, `"react": "19.2.4"` — both FOUND in `package.json`.
- Commits `68980cf`, `9811cb7`, `96959b1` — all FOUND in `git log`.

---
*Phase: 01-foundations-hardening*
*Completed: 2026-05-11*
