---
phase: 04-theming-css-vars-tailwind-4
plan: 08
subsystem: theming
tags: [theming, i18n, docs, smoke, validation]
requirements: [THEME-01, THEME-02, THEME-04, THEME-05]
dependency_graph:
  requires:
    - 04-01-constants-and-env-stub
    - 04-02-theme-module-scaffold
    - 04-03-globals-css-rewrite
    - 04-05-client-provider-hook-script-toggle
    - 04-06-dbuser-preferences-refactor
    - 04-07-root-layout-mount
  provides:
    - i18n keys for <ThemeToggle /> (settings.theme.*)
    - i18n key for SetThemeBody zod validator (errors.theme_invalid)
    - AGENTS.md "Theming (CSS vars + Tailwind 4)" subsection
    - Phase 4 invariant assertions in scripts/check-foundations.ts
  affects:
    - Future contributors auditing Phase 4 by inspection (AGENTS.md is the source of truth)
    - Pre-commit / per-task verification gate (bun run check:foundations)
tech-stack:
  added: []
  patterns:
    - i18n key parity invariant extended (en + es deep-equal)
    - Bun smoke harness extended with Phase 4 block (Phase 1+2+3+4 stack)
key-files:
  created:
    - .planning/phases/04-theming-css-vars-tailwind-4/04-08-SUMMARY.md
  modified:
    - src/modules/intl/locales/en.json
    - src/modules/intl/locales/es.json
    - AGENTS.md
    - scripts/check-foundations.ts
decisions:
  - "i18n keys for the toggle live under settings.theme.{title,light,dark,system} (D-54) and the validator surfaces errors.theme_invalid (D-53)"
  - "AGENTS.md theming section enumerates the rejected anti-patterns explicitly (no tailwind.config, no next-themes, no .dark class, no @media prefers-color-scheme cascade, no full subdoc replace) — audit-by-inspection requires the prohibitions to be readable in 30s"
  - "Phase 4 smoke block extends the existing Phase 3 catalog parity check rather than re-implementing flatten — keeps a single source of truth for key-set equality"
  - "PREFER-CS regex tightened to require an open brace ('{') to avoid false positives on documentation comments mentioning the rejected pattern"
  - "Flat-shape regex for setLocale scoped to findOneAndUpdate call so the legitimate return statement `return { locale: data.locale }` is not flagged"
metrics:
  duration: ~5min
  completed_date: 2026-05-29
---

# Phase 4 Plan 08: i18n-agents-and-smoke Summary

## One-liner

Closed Phase 4 by extending en/es catalogs with 5 new theme i18n keys, documenting the full theming convention in AGENTS.md (~80 lines of Spanish prose covering tokens / cookie / SSR / module pattern / DBUser subdoc / anti-patterns), and appending 11 new invariant assertions to scripts/check-foundations.ts so Phase 4 regressions trip the Bun smoke gate.

## Tasks Completed

| # | Task | Commit |
|---|------|--------|
| 1 | Extend en.json + es.json with theme i18n keys | `7dac329` |
| 2 | Extend AGENTS.md with the "Theming (CSS vars + Tailwind 4)" subsection | `f8278c6` |
| 3 | Extend scripts/check-foundations.ts with Phase 4 invariants | `586fe7c` |

## Files Created

- `.planning/phases/04-theming-css-vars-tailwind-4/04-08-SUMMARY.md` — this document.

## Files Modified

- `src/modules/intl/locales/en.json` — added `errors.theme_invalid` and `settings.theme.{title,light,dark,system}` (5 new keys).
- `src/modules/intl/locales/es.json` — added the same 5 keys with Spanish translations (`Tema inválido`, `Tema`, `Claro`, `Oscuro`, `Sistema`).
- `AGENTS.md` — inserted a new `### Theming (CSS vars + Tailwind 4)` subsection after the existing i18n subsection and before "Errores"; ~62 line insertion.
- `scripts/check-foundations.ts` — appended 11 Phase 4 assertions covering constants, barrel exports, globals.css content shape, anti-pattern absence (tailwind.config.*, next-themes, env stub), dot-notation refactor verification, validator behavior, and catalog deltas.

## Behavior Changes

- `<ThemeToggle />` (shipped in Plan 04-05) now renders translated option labels in both `en` (Theme / Light / Dark / System) and `es` (Tema / Claro / Oscuro / Sistema). Previously the keys were absent and `useTranslations("settings.theme")` would have surfaced missing-translation warnings at runtime.
- `SetThemeBody.safeParseAsync({ theme: "invalid" })` returns `success: false` with the i18n key `errors.theme_invalid` resolvable on the client.
- `bun run check:foundations` now runs the full Phase 1+2+3+4 suite (94 assertions total). The script exits 0; regressions on any Phase 4 invariant (renamed export, dropped i18n key, undone dot-notation refactor, restored env stub, accidental `next-themes` install, accidental `tailwind.config.*` reintroduction, weakened `SetThemeBody` enum) will trip an assertion on the next run.

## Verification

- `bun run check:foundations` — all assertions green (Phase 1+2+3+4).
- `bun lint` — pre-existing lint error in `src/types/intl.d.ts:16` (documented in `deferred-items.md` as LINT-01 from Plan 04-01). Not introduced by this plan; out of scope per executor SCOPE BOUNDARY rule.
- Manual JSON validation — both catalogs parse as valid JSON, identical flattened key sets when sorted.
- AGENTS.md grep verification — section header `### Theming` present; all required keywords (`@theme inline`, `data-theme="dark"`, `${APP_NAME}:theme`, `ThemeScript`, `getTheme`, `useTheme`, `preferences.theme`, `preferences.locale`, `danger`, `next-themes`, `oklch`) present; backticked `\`destructive\`` absent.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] AGENTS.md verify regex matched literal `` `destructive` `` even when used in the prohibition context**

- **Found during:** Task 2
- **Issue:** Initial wording wrote `(NO \`destructive\` — evitamos el alias shadcn/Radix)` which trips the `!grep '\`destructive\`'` verify assertion even though the intent is prohibition, not recommendation.
- **Fix:** Rephrased to `evitamos el alias destructive de shadcn/Radix` (no backticks on the rejected name) — keeps the prohibition explicit, satisfies the verify pattern.
- **Files modified:** `AGENTS.md`
- **Commit:** bundled into `f8278c6` (squashed before commit).

**2. [Rule 1 - Bug] Phase 4 D-17 smoke assertion matched documentation mentions of the rejected `@media (prefers-color-scheme: dark)` cascade**

- **Found during:** Task 3 (first `bun run check:foundations` failure).
- **Issue:** The plan's regex `/@media \(prefers-color-scheme: dark\)/` matches the literal text wherever it appears, including the documentation comment in `src/app/globals.css:17` which explains the prohibition. The assertion was meant to fail only on an active CSS rule.
- **Fix:** Tightened the regex to `/@media \(prefers-color-scheme: dark\)\s*\{/` — only fails when followed by the rule's opening brace. Added an inline comment in the assertion explaining the intent.
- **Files modified:** `scripts/check-foundations.ts`
- **Commit:** `586fe7c`

**3. [Rule 1 - Bug] Phase 4 D-50 flat-shape assertion false-positive on the legitimate return statement**

- **Found during:** Task 3 (second `bun run check:foundations` failure).
- **Issue:** The plan's regex `/\{ locale: data\.locale \}/` matched both the rejected `findOneAndUpdate({ uid }, { locale: data.locale })` form AND the unrelated public return statement `return { locale: data.locale };` in `setLocale`. The latter is the action's intended output and not the dot-notation refactor surface.
- **Fix:** Scoped the regex to the `findOneAndUpdate(...)` call: `/findOneAndUpdate\([^)]*,\s*\{\s*locale:\s*data\.locale\s*\}/`. The dot-notation refactor is now precisely enforced where it matters (the DB write) without flagging the unchanged return shape.
- **Files modified:** `scripts/check-foundations.ts`
- **Commit:** `586fe7c`

All three deviations are smoke-script / documentation precision fixes — no behavior change in application code.

## Deferred Issues

- **LINT-01** in `src/types/intl.d.ts:16:29` — pre-existing `boundaries/element-types` violation. Already documented in `.planning/phases/04-theming-css-vars-tailwind-4/deferred-items.md` since Plan 04-01. Out of scope per executor SCOPE BOUNDARY rule.

## Threat Flags

None. No new network endpoints, auth paths, file access patterns, or schema changes introduced. Catalogs contain only public UI strings (no secrets/PII/internal codes); AGENTS.md is documentation; check-foundations.ts is a smoke script not shipped to production.

## Self-Check: PASSED

- `src/modules/intl/locales/en.json` — FOUND, contains `theme_invalid` and `settings.theme.*` (verified by `bun run check:foundations` assertions 35).
- `src/modules/intl/locales/es.json` — FOUND, contains Tema/Claro/Oscuro/Sistema (verified by same assertion + catalog parity).
- `AGENTS.md` — FOUND, contains `### Theming` heading + all required keywords (verified via grep of section markers).
- `scripts/check-foundations.ts` — FOUND, contains Phase 4 assertion block (assertions 25–35 visible in last `bun run check:foundations` run).
- `.planning/phases/04-theming-css-vars-tailwind-4/04-08-SUMMARY.md` — being written now.
- Commit `7dac329` (Task 1) — present in `git log`.
- Commit `f8278c6` (Task 2) — present in `git log`.
- Commit `586fe7c` (Task 3) — present in `git log`.
- `bun run check:foundations` exits 0 with the Phase 4 block green.
