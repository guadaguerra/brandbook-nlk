---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 04-intl-formatter-helpers
completed: 2026-05-25
duration_min: 3
tasks_complete: 3
tasks_total: 3
status: complete
requirements: [I18N-01]
key_files:
  created:
    - src/modules/intl/helpers/format-number.ts
    - src/modules/intl/helpers/format-date.ts
    - src/modules/intl/helpers/format-list.ts
    - src/modules/intl/helpers/index.ts
  modified:
    - src/modules/intl/index.ts
commits:
  - bb3216a  # feat(03-04): add intl number formatter helpers
  - 5f098bc  # feat(03-04): add intl date formatter helpers
  - 67fe1a0  # feat(03-04): add formatList + wire intl helpers barrel
dependency_graph:
  requires:
    - src/modules/intl/types/locale.ts          # plan 03-02 — type-only import of SupportedLocale
    - src/modules/intl/helpers/accept-language.ts # plan 03-03 — re-exported by helpers barrel
  provides:
    - src/modules/intl/helpers/format-number.ts   # 4 number formatters
    - src/modules/intl/helpers/format-date.ts     # 5 date/relative-time formatters
    - src/modules/intl/helpers/format-list.ts     # 1 list formatter
    - src/modules/intl/helpers/index.ts           # barrel — 11 named exports
  affects:
    - src/modules/intl/index.ts                   # wired `export * from "./helpers"` so symbols importable from @/modules/intl
    - src/app/page.tsx                            # plan 03-12 smoke will consume helpers
tech_stack:
  added: []
  patterns:
    - "Pure Intl.* wrappers — zero deps, no caching (RESEARCH § Pattern 8 explicit defer)"
    - "Locale passed explicitly as SupportedLocale param (D-40) — same API server + client, no request context"
    - "Type-only `import type` for SupportedLocale (no runtime coupling)"
    - "JSDoc en español on every exported function (1-line, intent-only)"
decisions:
  - "Pure helpers, no next-intl runtime API (`useFormatter`/`getFormatter` explicitly rejected per D-40 — caller passes locale)"
  - "Caching deferred (RESEARCH § Pattern 8) — Phase 3 v1 has no measured hot path; Map-keyed cache documented as add-later"
  - "`relativeFromNow` UNITS/DIVISORS typed with `Intl.RelativeTimeFormatUnitSingular` instead of `Intl.RelativeTimeFormatUnit` (the latter forces redundant plural keys: years/quarters/months/...)"
metrics:
  duration_min: 3
  loc_added: 86
  loc_removed: 0
---

# Phase 3 Plan 04: Intl Formatter Helpers Summary

## One-liner

10 locale-aware formatter helpers (`Intl.NumberFormat` / `DateTimeFormat` / `RelativeTimeFormat` / `ListFormat`) plus a sub-barrel, all pure functions that accept `locale: SupportedLocale` explicitly (D-40 pattern, no request context).

## Outcome

| File                                          | Exports                                                                                                                      | LOC |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --- |
| `src/modules/intl/helpers/format-number.ts`   | `formatNumber`, `formatCurrency`, `formatPercent`, `formatThousand`                                                          | 21  |
| `src/modules/intl/helpers/format-date.ts`     | `formatDate`, `formatTime`, `formatDateTime`, `formatRelativeTime`, `relativeFromNow`                                        | 54  |
| `src/modules/intl/helpers/format-list.ts`     | `formatList`                                                                                                                 | 6   |
| `src/modules/intl/helpers/index.ts`           | re-exports of the 4 helper files (`accept-language` + 3 new)                                                                 | 4   |
| `src/modules/intl/index.ts` (modified +1 line) | added `export * from "./helpers"` so all 11 symbols available from `@/modules/intl`                                          | —   |

Total surface area exposed by `@/modules/intl/helpers`: **11 named exports**
(1 matcher from plan 03-03 + 4 number + 5 date + 1 list).

## Smoke matrix passed

`formatCurrency(1234.56, "USD", "en")` → `$1,234.56` (exact match against the success criterion).

All 11 helper functions produce non-empty strings for sample inputs:

| Helper                                              | Sample call                                       | Output (ICU current) |
| --------------------------------------------------- | ------------------------------------------------- | -------------------- |
| `formatNumber(1234, "en")`                          | thousand separator                                | `1,234`              |
| `formatCurrency(9.5, "USD", "en")`                  | ISO 4217 currency                                 | `$9.50`              |
| `formatCurrency(1234.56, "USD", "en")`              | acceptance criterion                              | `$1,234.56`          |
| `formatPercent(0.125, "en")`                        | rounds to no fraction digits by default           | `13%`                |
| `formatThousand(1000000, "en")`                     | `useGrouping: true` alias                         | `1,000,000`          |
| `formatDate(new Date(), "en")`                      | `dateStyle: "medium"`                             | `May 25, 2026`       |
| `formatTime(new Date(), "en")`                      | `timeStyle: "short"`                              | `9:43 PM`            |
| `formatDateTime(new Date(), "en")`                  | medium + short                                    | `May 25, 2026 at 9:43 PM` |
| `formatRelativeTime(-3, "day", "en")`               | raw wrapper (caller computes diff)                | `3 days ago`         |
| `relativeFromNow(date 3 days ago, "en")`            | auto-pick unit                                    | `3 days ago`         |
| `formatList(["A","B","C"], "en")`                   | `Intl.ListFormat` conjunction default             | `A, B, and C`        |

## Verification gates (all green)

- `npx tsc --noEmit` → exit 0
- `bun lint` → clean (only pre-existing v5→v6 boundaries warnings from Phase 1)
- `bun run build` → ✓ Compiled successfully in 2.4s (4/4 static pages, Proxy registered)
- Barrel smoke (`import * as helpers from "./src/modules/intl/helpers"`) found all 11 expected symbols as `typeof === "function"`
- Module-level smoke (`import * as intl from "./src/modules/intl"`) confirmed `SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, and all 11 helpers reachable from `@/modules/intl`

All acceptance greps returned the expected counts:

| File                  | Grep                                       | Expected | Got |
| --------------------- | ------------------------------------------ | -------- | --- |
| `format-number.ts`    | `^export function formatNumber`            | 1        | 1   |
| `format-number.ts`    | `^export function formatCurrency`          | 1        | 1   |
| `format-number.ts`    | `^export function formatPercent`           | 1        | 1   |
| `format-number.ts`    | `^export function formatThousand`          | 1        | 1   |
| `format-number.ts`    | `next-intl`                                | 0        | 0   |
| `format-number.ts`    | `import type { SupportedLocale }`          | 1        | 1   |
| `format-date.ts`      | `^export function formatDate(...)` (anchored exact) | 1 | 1 (line 4) |
| `format-date.ts`      | `^export function formatTime`              | 1        | 1   |
| `format-date.ts`      | `^export function formatDateTime`          | 1        | 1   |
| `format-date.ts`      | `^export function formatRelativeTime`      | 1        | 1   |
| `format-date.ts`      | `^export function relativeFromNow`         | 1        | 1   |
| `format-date.ts`      | `Number.POSITIVE_INFINITY`                 | 1        | 1   |
| `format-date.ts`      | `quarter: 7776000`                         | 1        | 1   |
| `format-date.ts`      | `next-intl`                                | 0        | 0   |
| `format-list.ts`      | `^export function formatList`              | 1        | 1   |
| `helpers/index.ts`    | each `^export \* from "./<file>"`          | 1 each   | 1 each |

## Deviations from plan

### Rule 1 — Bug

**1. `relativeFromNow` types: `Intl.RelativeTimeFormatUnit` → `Intl.RelativeTimeFormatUnitSingular`**

- **Found during:** Task 2 (`npx tsc --noEmit` after writing the verbatim D-47 shape).
- **Issue:** `Intl.RelativeTimeFormatUnit` is a union of *both* singular (`"year"`, `"month"`, ...) *and* plural (`"years"`, `"months"`, ...) literals. `Record<Intl.RelativeTimeFormatUnit, number>` therefore requires 16 keys, but the verbatim CONTEXT D-47 DIVISORS table only lists 8 singular keys (`second`, `minute`, ..., `year`). TS error TS2740: missing properties `years, quarters, months, weeks, ...`.
- **Fix:** Typed `UNITS` and `DIVISORS` as `Intl.RelativeTimeFormatUnitSingular` (the singular-only subset). The UNITS table picks singular labels exclusively, and `Intl.RelativeTimeFormat.format(value, unit)` accepts both singular and plural via the wider `RelativeTimeFormatUnit` (covariant input), so passing a singular still type-checks.
- **Files modified:** `src/modules/intl/helpers/format-date.ts`
- **Commit:** `5f098bc`

### Rule 2 — Missing critical functionality

**2. Wire `export * from "./helpers"` in `src/modules/intl/index.ts`**

- **Found during:** Task 3 (success criteria require `bun -e "import {formatCurrency} from './src/modules/intl/helpers/format-number.ts'"` AND the module-level docstring at the top of `intl/index.ts` says "Public surface — populated incrementalmente por plans 03-04..03-07").
- **Issue:** Without the re-export, consumers can only reach helpers via the deep path `@/modules/intl/helpers/...` — the module's documented public surface promise was unfulfilled at the 03-04 milestone.
- **Fix:** Added a single line `export * from "./helpers"` after the existing constants/types re-exports. Symbol set is disjoint from current exports (`SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, `SupportedLocale` vs. the 11 helper functions), so no `export *` conflicts.
- **Files modified:** `src/modules/intl/index.ts`
- **Commit:** `67fe1a0` (bundled with Task 3 since the barrel wiring is what made the success-criterion path work).

## Decisions made (locked in code)

- **No `next-intl` runtime API.** D-40 stands: `useFormatter()` / `getFormatter()` were explicitly rejected. Helpers are pure transformations parameterized by locale; same call site works in server components, client components, route handlers, and server actions.
- **No caching of `Intl.*` instances.** RESEARCH § Pattern 8 explicitly defers memoization (e.g. `Map<string, Intl.NumberFormat>` keyed on `locale|JSON.stringify(options)`) until a profiler shows a hot path. Phase 3 v1 has no measured hot path; cost is allocation per call, which is well-understood and reversible.
- **`relativeFromNow` carries a full `DIVISORS` record including `quarter: 7776000`.** The UNITS thresholds table never picks `quarter` (week → month skip), but keeping the divisor entry means a caller using `formatRelativeTime(-1, "quarter", locale)` for custom diff logic doesn't drift from this file's semantics.
- **Non-null assertion `UNITS.find(...)!` is safe.** The terminal entry uses `Number.POSITIVE_INFINITY` as the threshold, guaranteeing a match for any finite `absSec`. Documented in T-03-04-01.
- **`formatList` keeps `items: string[]` (not `Iterable<string>`).** Matches the verbatim D-43 shape; `Intl.ListFormat.format` accepts a wider iterable but the narrower array signature is inspection-friendly.

## Threat surface scan

No new threat surface introduced. The plan's `<threat_model>` mitigations are honored:

- **T-03-04-01 (DoS via `relativeFromNow` find):** `UNITS.find(...)` is O(7), bounded by the array literal; non-null assertion safe per `POSITIVE_INFINITY` terminal entry.
- **T-03-04-02 (locale tampering):** accepted — `SupportedLocale` enforces at compile time; if a caller forces an off-list locale via `as` cast, `Intl.*` does best-fit ICU resolution at runtime (graceful, no crash).
- **T-03-04-03 (currency amount info leak):** accepted — helpers don't log; caller is responsible for context-appropriate use.
- **T-03-04-04 (Intl.* instantiation cost):** accepted — defer-to-profiler stance.

## Next

- Plan 03-05 (validate shape refactor) consumes the locale primitives for parity with i18n keys.
- Plan 03-07 (`intl/server/queries`) wires `getRequestLocale` and now-completes the request-chain prereqs for plans 03-09 and 03-10.
- Plan 03-12 smoke check will exercise these helpers from `src/app/page.tsx` (server component + client component scenarios both supported by the D-40 design).

## Self-Check: PASSED

- `src/modules/intl/helpers/format-number.ts` → FOUND
- `src/modules/intl/helpers/format-date.ts` → FOUND
- `src/modules/intl/helpers/format-list.ts` → FOUND
- `src/modules/intl/helpers/index.ts` → FOUND
- `src/modules/intl/index.ts` (modified) → FOUND
- commit `bb3216a` → FOUND
- commit `5f098bc` → FOUND
- commit `67fe1a0` → FOUND
